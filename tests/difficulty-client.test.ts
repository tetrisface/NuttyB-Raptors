/**
 * Tests for the stats service client: one request per question, shared by
 * everyone who follows it, and asked again while the tweaks are missing from
 * the answer.
 */

import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import { followEstimate, getEstimateState } from '@/lib/difficulty/client';

const counted = (winChance: number) =>
    Response.json({
        team_sizes: [
            { human_team_size: 12, player_win_probability: winChance },
        ],
    });
const withoutTweaks = (winChance: number) =>
    Response.json({
        team_sizes: [
            { human_team_size: 12, player_win_probability: winChance },
        ],
        tweak_content_pending: true,
    });

const realFetch = globalThis.fetch;
const realSetTimeout = globalThis.setTimeout;

/** Replaces fetch: each request gets the next answer, the last one repeating */
function serviceAnswers(...answers: (() => Response)[]): () => number {
    const fake = mock(async () => {
        const next = Math.min(fake.mock.calls.length, answers.length) - 1;
        return answers[next]();
    });
    globalThis.fetch = fake as unknown as typeof fetch;
    return () => fake.mock.calls.length;
}

const winChance = (body: string) =>
    getEstimateState(body)?.estimate?.sizes[0].winChance;

/** Long enough for every answer the shortened waits lead to */
const settled = () => new Promise((resolve) => realSetTimeout(resolve, 30));

beforeEach(() => {
    // The waits between two asks of the same question pass at once
    globalThis.setTimeout = ((callback: () => void) =>
        realSetTimeout(callback, 0)) as unknown as typeof setTimeout;
});

afterEach(() => {
    globalThis.fetch = realFetch;
    globalThis.setTimeout = realSetTimeout;
});

describe('followEstimate', () => {
    test('asks once for an answer that counts the tweaks, and keeps it', async () => {
        const requests = serviceAnswers(() => counted(0.28));

        const stop = followEstimate('counted', () => {}, true);
        await settled();

        expect(winChance('counted')).toBe(0.28);
        expect(requests()).toBe(1);
        stop();
        expect(winChance('counted')).toBe(0.28);
    });

    test('shows figures without the tweaks at once, then the ones that count them', async () => {
        const requests = serviceAnswers(
            () => withoutTweaks(0.22),
            () => withoutTweaks(0.22),
            () => counted(0.28)
        );
        const shown: unknown[] = [];

        const stop = followEstimate(
            'read later',
            () => {
                const estimate = getEstimateState('read later')?.estimate;
                shown.push([
                    winChance('read later'),
                    estimate?.isWithoutTweaks,
                ]);
            },
            true
        );
        await settled();

        expect(shown).toEqual([
            [0.22, true],
            [0.22, true],
            [0.28, false],
        ]);
        expect(requests()).toBe(3);
        stop();
    });

    test('stops asking about tweaks the service never reads', async () => {
        const requests = serviceAnswers(() => withoutTweaks(0.22));

        const stop = followEstimate('never read', () => {}, true);
        await settled();

        // The first ask and four more
        expect(requests()).toBe(5);
        expect(getEstimateState('never read')?.estimate?.isWithoutTweaks).toBe(
            true
        );
        stop();
        // Incomplete, so the next visit asks afresh
        expect(getEstimateState('never read')).toBeUndefined();
    });

    test('asks no more once nobody follows', async () => {
        // The wait before asking again is real here, and never ends
        globalThis.setTimeout = realSetTimeout;
        const requests = serviceAnswers(() => withoutTweaks(0.22));

        const stop = followEstimate('left', () => {}, true);
        await settled();
        stop();
        await settled();

        expect(requests()).toBe(1);
        expect(getEstimateState('left')).toBeUndefined();
    });

    test('shares one request between followers of the same question', async () => {
        const requests = serviceAnswers(() => counted(0.28));

        const stopFirst = followEstimate('both', () => {}, false);
        const stopSecond = followEstimate('both', () => {}, true);
        await settled();

        expect(requests()).toBe(1);
        stopFirst();
        stopSecond();
    });

    test('keeps the figures it has when asking again fails', async () => {
        serviceAnswers(
            () => withoutTweaks(0.22),
            () => new Response('busy', { status: 429 }),
            () => counted(0.28)
        );
        const shown: unknown[] = [];

        const stop = followEstimate(
            'flaky',
            () => shown.push(winChance('flaky')),
            true
        );
        await settled();

        expect(shown).toEqual([0.22, 0.22, 0.28]);
        stop();
    });

    test('waits for a busy service instead of giving up', async () => {
        const requests = serviceAnswers(
            () => new Response('busy', { status: 429 }),
            () => new Response('busy', { status: 503 }),
            () => counted(0.28)
        );
        const shown: unknown[] = [];

        const stop = followEstimate(
            'busy',
            () => shown.push(getEstimateState('busy')?.status),
            true
        );
        await settled();

        expect(shown).toEqual(['ready']);
        expect(requests()).toBe(3);
        stop();
    });

    test('does not repeat a question the service rejects', async () => {
        const requests = serviceAnswers(
            () => new Response('bad request', { status: 400 })
        );

        const stop = followEstimate('rejected', () => {}, true);
        await settled();

        expect(getEstimateState('rejected')).toEqual({ status: 'unavailable' });
        expect(requests()).toBe(1);
        stop();
    });

    test('says so when there is no answer, or no win chance in it', async () => {
        serviceAnswers(() => new Response('busy', { status: 503 }));
        const stopFailing = followEstimate('failing', () => {}, true);
        await settled();
        expect(getEstimateState('failing')).toEqual({ status: 'unavailable' });
        stopFailing();

        serviceAnswers(() => Response.json({ degradation: 'endless_mode' }));
        const stopDeclined = followEstimate('declined', () => {}, true);
        await settled();
        expect(getEstimateState('declined')).toEqual({ status: 'unavailable' });
        stopDeclined();
    });
});
