'use client';

import type React from 'react';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { useDebouncedValue } from '@mantine/hooks';

import { useTweakDataContext } from '@/components/contexts/tweak-data-context';
import { useEstimate } from '@/hooks/use-estimate';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { DIFFICULTY_VARIANT_STORAGE_KEY } from '@/lib/configuration-storage/keys';
import type { EstimateState } from '@/lib/difficulty/client';
import { toStatsQuestion } from '@/lib/difficulty/question';
import {
    type DifficultyVariant,
    parseDifficultyVariant,
} from '@/lib/difficulty/variants';

/** Address bar parameter that opens a variant, for sharing a link to it */
const VARIANT_PARAMETER = 'difficulty';

/**
 * Typing a number or clicking through options asks once, at the end: every
 * setup asked about is a tweak mix the service has to work out.
 */
const ASK_AFTER_QUIET_MS = 1000;

const STILL_CHANGING: EstimateState = { status: 'loading' };

/** Variants that show the current settings' estimate without being asked */
const LIVE_VARIANTS: ReadonlySet<DifficultyVariant> = new Set([
    'line',
    'ten',
    'sizes',
    'played',
    'versus',
]);

interface DifficultyContextValue {
    variant: DifficultyVariant;
    setVariant: (variant: DifficultyVariant) => void;
    /** Player seats in the lobby the current settings set up */
    seats: number;
    /** The lobby size the figures are for; nothing means a full lobby */
    chosenPlayers?: number;
    setChosenPlayers: (players: number | undefined) => void;
    /** The current settings' estimate, while some part of the page shows it */
    state?: EstimateState;
    /** Whether the on-request variant is asking */
    isRequested: boolean;
    setRequested: (isRequested: boolean) => void;
}

const DifficultyContext = createContext<DifficultyContextValue | undefined>(
    undefined
);

export function useDifficultyContext(): DifficultyContextValue {
    const context = useContext(DifficultyContext);

    if (!context)
        throw new Error(
            'useDifficultyContext must be used within a DifficultyProvider'
        );

    return context;
}

export function DifficultyProvider({
    children,
}: {
    children: React.ReactNode;
}) {
    const { commandText } = useTweakDataContext();
    const [variant, setStoredVariant] = useLocalStorage<DifficultyVariant>(
        DIFFICULTY_VARIANT_STORAGE_KEY,
        // Asks the service nothing until the button is pressed
        'request',
        { onLoad: (stored) => parseDifficultyVariant(stored) ?? null }
    );
    const [chosenPlayers, setChosenPlayers] = useState<number>();
    const [isRequested, setRequested] = useState(false);

    // A link with ?difficulty=<variant> opens that variant. Nothing is asked
    // before the link is read: the variant it names may ask nothing at all.
    const [isLinkRead, setLinkRead] = useState(false);
    useEffect(() => {
        const linked = parseDifficultyVariant(
            new URLSearchParams(window.location.search).get(VARIANT_PARAMETER)
        );
        if (linked) setStoredVariant(linked);
        setLinkRead(true);
    }, [setStoredVariant]);

    const [quietCommandText] = useDebouncedValue(
        commandText,
        ASK_AFTER_QUIET_MS
    );
    const question = useMemo(
        () => toStatsQuestion(quietCommandText),
        [quietCommandText]
    );
    const seats = question?.seats ?? 0;
    const isShown =
        isLinkRead &&
        (LIVE_VARIANTS.has(variant) || (variant === 'request' && isRequested));
    const state = useEstimate(isShown ? question?.body : undefined, true);

    const value: DifficultyContextValue = {
        variant,
        setVariant: (next) => {
            setStoredVariant(next);
            setRequested(false);
            // Keeps the address bar a link to what is on screen
            window.history.replaceState(
                null,
                '',
                `?${VARIANT_PARAMETER}=${next}`
            );
        },
        seats,
        // A smaller map may have fewer seats than the size chosen before
        chosenPlayers:
            chosenPlayers && chosenPlayers < seats ? chosenPlayers : undefined,
        setChosenPlayers,
        // Settings that just changed have no estimate yet, not the old one
        state: commandText === quietCommandText ? state : STILL_CHANGING,
        isRequested,
        setRequested,
    };

    return (
        <DifficultyContext.Provider value={value}>
            {children}
        </DifficultyContext.Provider>
    );
}
