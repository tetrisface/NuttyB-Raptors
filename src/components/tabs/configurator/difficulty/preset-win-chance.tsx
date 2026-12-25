'use client';

import type React from 'react';

import { Group, Progress, Stack, Text } from '@mantine/core';

import { LabelWithTooltip } from '@/components/common/label-with-tooltip';
import { useDifficultyContext } from '@/components/contexts/difficulty-context';
import { usePresetEstimate } from '@/hooks/use-preset-estimate';
import { estimateFor, formatWinChance } from '@/lib/difficulty/estimate';
import type { Preset } from '@/lib/presets/registry';

import { PlayersSelect, WIN_CHANCE_HELP, WIN_COLOR } from './parts';

const Figure: React.FC<{ preset: Preset }> = ({ preset }) => {
    const { chosenPlayers } = useDifficultyContext();
    const state = usePresetEstimate(preset);
    const winChance =
        state?.estimate && estimateFor(state.estimate, chosenPlayers).winChance;

    return (
        // Pushed to the card's bottom edge, so the figures line up across cards
        <Stack gap={4} mt='auto' pt='xs'>
            <Text size='xs' c='dimmed'>
                {winChance === undefined
                    ? state?.status === 'unavailable'
                        ? 'No estimate'
                        : 'Estimating…'
                    : `Win chance about ${formatWinChance(winChance)}${state?.estimate?.isWithoutTweaks ? ', tweaks not counted yet' : ''}`}
            </Text>
            <Progress
                size='xs'
                value={(winChance ?? 0) * 100}
                color={WIN_COLOR}
            />
        </Stack>
    );
};

/** A preset card's win chance, while the preset cards variant is on. */
export const PresetWinChance: React.FC<{ preset: Preset }> = ({ preset }) => {
    const { variant } = useDifficultyContext();
    return variant === 'presets' ? <Figure preset={preset} /> : null;
};

/** Says which lobby size the preset cards' win chances are for. */
export const PresetWinChanceCaption: React.FC = () => {
    const { variant } = useDifficultyContext();
    if (variant !== 'presets') return null;

    return (
        <Group gap='xs'>
            <Text size='sm' component='div'>
                <LabelWithTooltip
                    label='Win chances for'
                    tooltip={WIN_CHANCE_HELP}
                />
            </Text>
            <PlayersSelect />
        </Group>
    );
};
