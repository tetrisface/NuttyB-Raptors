/**
 * Asks the BAR PvE stats service (https://pve.bar) and keeps its answers, so
 * every part of the page that shows the same setup shares one request.
 */

import { type Estimate, readEstimate } from './estimate';

const ENDPOINT = 'https://d29i3oohxql6zz.cloudfront.net/api/v1/stats';

/** The service can take half a minute to wake up */
const TIMEOUT_MS = 60_000;

/**
 * The waits before asking again about figures that leave the tweaks out. The
 * service reads a tweak mix it has not met in 8 to 122 seconds, half of them
 * within 14 (103 mixes, 2026-12-24). Few waits, because everyone who asks the
 * service shares one allowance.
 */
const ASK_AGAIN_AFTER_MS = [12_000, 15_000, 25_000, 50_000];

/**
 * The waits before asking again when the service is busy. It answers one
 * request at a time and refuses the rest, so a refusal says little.
 */
const RETRY_BUSY_AFTER_MS = [1_500, 4_000, 10_000];

/** A refusal that asking again will not change */
class FinalError extends Error {}

export interface EstimateState {
    status: 'loading' | 'ready' | 'unavailable';
    estimate?: Estimate;
}

interface Entry {
    state: EstimateState;
    listeners: Set<() => void>;
    /** How often it was asked again */
    repeats: number;
    /** How often in a row the service was too busy to answer */
    refusals: number;
    timer?: ReturnType<typeof setTimeout>;
}

const entries = new Map<string, Entry>();

// One request at a time: the service answers them one by one anyway
const waiting: (() => Promise<void>)[] = [];
let isBusy = false;

async function work(): Promise<void> {
    if (isBusy) return;
    isBusy = true;
    try {
        for (let task = waiting.shift(); task; task = waiting.shift())
            await task();
    } finally {
        isBusy = false;
    }
}

async function ask(body: string): Promise<Estimate | undefined> {
    const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
        const isBusy = response.status === 429 || response.status >= 500;
        const message = `HTTP ${response.status}`;
        throw isBusy ? new Error(message) : new FinalError(message);
    }
    return readEstimate(await response.json());
}

async function answer(body: string, entry: Entry): Promise<void> {
    // Nobody shows this setup any more
    if (entry.listeners.size === 0) return;

    try {
        const estimate = await ask(body);
        entry.state = estimate
            ? { status: 'ready', estimate }
            : { status: 'unavailable' };
    } catch (error) {
        console.warn('[difficulty] The stats service did not answer:', error);
        const wait = RETRY_BUSY_AFTER_MS[entry.refusals];
        const isFinal = error instanceof FinalError || wait === undefined;
        if (!entry.state.estimate && !isFinal) {
            entry.refusals += 1;
            entry.timer = setTimeout(() => enqueue(body, entry, true), wait);
            return;
        }
        // Asking again in vain keeps the figures already there
        if (!entry.state.estimate) entry.state = { status: 'unavailable' };
    }
    for (const notify of entry.listeners) notify();

    const delay = ASK_AGAIN_AFTER_MS[entry.repeats];
    if (!entry.state.estimate?.isWithoutTweaks || delay === undefined) return;
    entry.repeats += 1;
    entry.timer = setTimeout(() => enqueue(body, entry, false), delay);
}

function enqueue(body: string, entry: Entry, isUrgent: boolean): void {
    const task = () => answer(body, entry);
    if (isUrgent) waiting.unshift(task);
    else waiting.push(task);
    void work();
}

/**
 * Follows the estimate for a request body, asking the service if nobody has.
 *
 * @param isUrgent Asked before the requests already waiting
 * @returns Stops following
 */
export function followEstimate(
    body: string,
    notify: () => void,
    isUrgent: boolean
): () => void {
    const known = entries.get(body);
    const followed: Entry = known ?? {
        state: { status: 'loading' },
        listeners: new Set(),
        repeats: 0,
        refusals: 0,
    };
    // Before asking: a request nobody follows is dropped
    followed.listeners.add(notify);
    if (!known) {
        entries.set(body, followed);
        enqueue(body, followed, isUrgent);
    }

    return () => {
        followed.listeners.delete(notify);
        if (followed.listeners.size > 0) return;
        // Only a complete answer is worth keeping for the next visit
        const { estimate } = followed.state;
        if (estimate && !estimate.isWithoutTweaks) return;
        clearTimeout(followed.timer);
        entries.delete(body);
    };
}

/** The estimate for a request body, as far as it is known */
export function getEstimateState(body: string): EstimateState | undefined {
    return entries.get(body)?.state;
}
