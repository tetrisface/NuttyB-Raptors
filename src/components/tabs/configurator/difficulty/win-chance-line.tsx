'use client';

import type React from 'react';

import { Group, Progress, Stack, Text } from '@mantine/core';

import { LabelWithTooltip } from '@/components/common/label-with-tooltip';
import { useDifficultyContext } from '@/components/contexts/difficulty-context';
import { estimateFor, formatWinChance } from '@/lib/difficulty/estimate';

import {
    describeLobby,
    WAITING,
    WIN_CHANCE_HELP,
    WIN_COLOR,
    WITHOUT_TWEAKS,
} from './parts';

/** One line in the style of the slot meters: the win chance of a full lobby. */
export const WinChanceLine: React.FC = () => {
    const { state, seats } = useDifficultyContext();
    const estimate = state?.estimate;
    const winChance = estimate && estimateFor(estimate).winChance;
    const margin = estimate?.plusMinus
        ? ` Good to about ${Math.round(estimate.plusMinus)} points either way.`
        : '';

    return (
        <Stack gap={4}>
            <Group justify='space-between' wrap='nowrap'>
                <Text size='sm' component='div'>
                    <LabelWithTooltip
                        label={`Win chance, ${describeLobby(seats)}`}
                        tooltip={WIN_CHANCE_HELP + margin}
                    />
                </Text>
                <Text size='sm'>
                    {winChance === undefined
                        ? state?.status === 'unavailable'
                            ? 'no estimate'
                            : WAITING
                        : `about ${formatWinChance(winChance)}`}
                </Text>
            </Group>
            <Progress value={(winChance ?? 0) * 100} color={WIN_COLOR} />
            {estimate?.isWithoutTweaks && (
                <Text size='sm' c='dimmed'>
                    {WITHOUT_TWEAKS}
                </Text>
            )}
        </Stack>
    );
};
