'use client';

import type React from 'react';

import { Group, Progress, Stack, Text } from '@mantine/core';

import { LabelWithTooltip } from '@/components/common/label-with-tooltip';
import { useDifficultyContext } from '@/components/contexts/difficulty-context';
import { usePresetsContext } from '@/components/contexts/presets-context';
import { usePresetEstimate } from '@/hooks/use-preset-estimate';
import type { EstimateState } from '@/lib/difficulty/client';
import {
    compareWinChance,
    estimateFor,
    formatWinChance,
} from '@/lib/difficulty/estimate';

import {
    describeLobby,
    WAITING,
    WIN_CHANCE_HELP,
    WIN_COLOR,
    WITHOUT_TWEAKS,
} from './parts';

interface RowProps {
    label: string;
    state?: EstimateState;
    winChance?: number;
}

const Row: React.FC<RowProps> = ({ label, state, winChance }) => (
    <Stack gap={4}>
        <Group justify='space-between' wrap='nowrap'>
            <Text size='sm' truncate>
                {label}
            </Text>
            <Text size='sm' flex='none'>
                {winChance === undefined
                    ? state?.status === 'unavailable'
                        ? 'no estimate'
                        : WAITING
                    : `about ${formatWinChance(winChance)}`}
            </Text>
        </Group>
        <Progress value={(winChance ?? 0) * 100} color={WIN_COLOR} />
    </Stack>
);

const VERDICTS = {
    harder: (name: string) => `Harder than ${name}.`,
    easier: (name: string) => `Easier than ${name}.`,
    same: (name: string) =>
        `About as hard as ${name}: the gap is within the estimate's margin.`,
};

/** The changed settings next to the preset they started from. */
export const VersusPreset: React.FC = () => {
    const { state, seats, chosenPlayers } = useDifficultyContext();
    const { activePresetId, builtInPresets, localPresets, isModified } =
        usePresetsContext();
    const preset = [...builtInPresets, ...localPresets].find(
        (candidate) => candidate.id === activePresetId
    );
    const presetState = usePresetEstimate(preset);

    const own =
        state?.estimate && estimateFor(state.estimate, chosenPlayers).winChance;
    const presets =
        presetState?.estimate &&
        estimateFor(presetState.estimate, chosenPlayers).winChance;

    // Figures with and without their tweaks say nothing about each other
    const isWithoutTweaks =
        state?.estimate?.isWithoutTweaks ||
        presetState?.estimate?.isWithoutTweaks;

    return (
        <Stack gap='xs'>
            <Text size='sm' component='div'>
                <LabelWithTooltip
                    label={`Win chance, ${describeLobby(seats, chosenPlayers)}`}
                    tooltip={WIN_CHANCE_HELP}
                />
            </Text>
            {preset && (
                <Row
                    label={`${preset.name} preset`}
                    state={presetState}
                    winChance={presets}
                />
            )}
            {(isModified || !preset) && (
                <Row
                    label={preset ? 'With your changes' : 'Your settings'}
                    state={state}
                    winChance={own}
                />
            )}
            {preset && (
                <Text size='sm' c='dimmed'>
                    {isWithoutTweaks
                        ? WITHOUT_TWEAKS
                        : !isModified
                          ? 'Change a setting to compare it with the preset.'
                          : own === undefined || presets === undefined
                            ? 'Comparing…'
                            : VERDICTS[
                                  compareWinChance(
                                      own,
                                      presets,
                                      state?.estimate?.plusMinus
                                  )
                              ](preset.name)}
                </Text>
            )}
        </Stack>
    );
};
