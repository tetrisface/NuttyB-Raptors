'use client';

import type React from 'react';

import { Stack } from '@mantine/core';

import { useDifficultyContext } from '@/components/contexts/difficulty-context';
import type { DifficultyVariant } from '@/lib/difficulty/variants';

import { LobbySizeBars } from './lobby-size-bars';
import { OnRequest } from './on-request';
import { EstimateSource } from './parts';
import { PlayedGames } from './played-games';
import { TenLobbies } from './ten-lobbies';
import { VersusPreset } from './versus-preset';
import { WinChanceLine } from './win-chance-line';

/** Which variant shows where: beside the commands, or in the Difficulty section */
const PLACES: Record<
    'commands' | 'section',
    Partial<Record<DifficultyVariant, React.FC>>
> = {
    commands: {
        request: OnRequest,
        line: WinChanceLine,
        versus: VersusPreset,
    },
    section: { ten: TenLobbies, sizes: LobbySizeBars, played: PlayedGames },
};

/** The active variant's display, if this is its place on the page. */
export const DifficultySlot: React.FC<{ place: keyof typeof PLACES }> = ({
    place,
}) => {
    const { variant } = useDifficultyContext();
    const Shown = PLACES[place][variant];
    if (!Shown) return null;
    if (place === 'commands') return <Shown />;

    return (
        <Stack gap='xs' pt='xs'>
            <Shown />
            <EstimateSource />
        </Stack>
    );
};
