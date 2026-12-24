'use client';

import type React from 'react';

import { Anchor, Group, Loader, NativeSelect, Text } from '@mantine/core';

import { useDifficultyContext } from '@/components/contexts/difficulty-context';
import {
    type Estimate,
    estimateFor,
    type SizeEstimate,
} from '@/lib/difficulty/estimate';

/** One colour for every win chance: it is a measure, not good or bad */
export const WIN_COLOR = 'grape';

export const WIN_CHANCE_HELP =
    'How often lobbies with these settings win, as BAR PvE stats (pve.bar) estimates it from recorded Raptors games. It knows the settings, not who is playing.';

/** "full lobby of 12", or "8 players" once a size is chosen */
export function describeLobby(seats: number, chosenPlayers?: number): string {
    if (chosenPlayers === undefined) return `full lobby of ${seats}`;
    return chosenPlayers === 1 ? '1 player' : `${chosenPlayers} players`;
}

/** Picks the lobby size every figure on the page is for. */
export const PlayersSelect: React.FC = () => {
    const { seats, chosenPlayers, setChosenPlayers } = useDifficultyContext();

    return (
        <NativeSelect
            size='xs'
            aria-label='Lobby size'
            value={chosenPlayers ?? ''}
            onChange={(event) =>
                setChosenPlayers(Number(event.currentTarget.value) || undefined)
            }
            data={[
                { value: '', label: `Full lobby (${seats})` },
                ...Array.from({ length: Math.max(0, seats - 1) }, (_, i) => ({
                    value: String(i + 1),
                    label: describeLobby(seats, i + 1),
                })),
            ]}
        />
    );
};

/** What a figure's place says until the first answer */
export const WAITING = 'asking…';

/** Under figures the service gave before it had read the tweaks */
export const WITHOUT_TWEAKS =
    'Not counting your tweaks yet. The service is reading them, which usually takes under a minute.';

interface WithEstimateProps {
    /** Draws the estimate for the chosen lobby size */
    children: (estimate: Estimate, size: SizeEstimate) => React.ReactNode;
}

/**
 * The current settings' estimate, or one quiet line while there is none: the
 * configurator works the same with or without an answer.
 */
export const WithEstimate: React.FC<WithEstimateProps> = ({ children }) => {
    const { state, chosenPlayers } = useDifficultyContext();

    if (state?.estimate)
        return (
            <>
                {children(
                    state.estimate,
                    estimateFor(state.estimate, chosenPlayers)
                )}
                {state.estimate.isWithoutTweaks && (
                    <Text size='sm' c='dimmed'>
                        {WITHOUT_TWEAKS}
                    </Text>
                )}
            </>
        );
    if (state?.status === 'unavailable')
        return (
            <Text size='sm' c='dimmed'>
                No estimate right now.
            </Text>
        );
    return (
        <Group gap='xs'>
            <Loader size='xs' />
            <Text size='sm' c='dimmed'>
                Asking how hard this is…
            </Text>
        </Group>
    );
};

/** Says where the figures come from and what they leave out. */
export const EstimateSource: React.FC = () => {
    const { state } = useDifficultyContext();
    const games = state?.estimate?.games;

    return (
        <Text size='xs' c='dimmed'>
            Estimated by{' '}
            <Anchor href='https://pve.bar' target='_blank' inherit>
                BAR PvE stats
            </Anchor>
            {games ? ` from ${games.toLocaleString('en')} recorded` : ' from'}{' '}
            Raptors games. It knows the settings, not who is playing.
        </Text>
    );
};
