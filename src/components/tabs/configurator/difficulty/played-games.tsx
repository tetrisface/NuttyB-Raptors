'use client';

import type React from 'react';

import { Box, Flex, Group, Stack, Text } from '@mantine/core';

import { LabelWithTooltip } from '@/components/common/label-with-tooltip';

import { PlayersSelect, WIN_COLOR, WithEstimate } from './parts';

/**
 * Where the setup sits among the Raptors games people played: every bar is a
 * group of recorded games, easiest on the left, and the setup's own is marked.
 */
export const PlayedGames: React.FC<{ hidePlayers?: boolean }> = ({
    hidePlayers,
}) => {
    return (
        <Stack gap='xs'>
            <Group justify='space-between'>
                <Text fw={500} component='div'>
                    <LabelWithTooltip
                        label='Among recorded Raptors games'
                        tooltip='Every Raptors game BAR PvE stats (pve.bar) has on record, with or without NuttyB, sorted from the easiest setups to the hardest. The marked bar is where a lobby with these settings would be.'
                    />
                </Text>
                {!hidePlayers && <PlayersSelect />}
            </Group>
            <WithEstimate>
                {(estimate, size) => {
                    const most = Math.max(
                        1,
                        ...estimate.played.map((bar) => bar.games)
                    );
                    // The last bar also holds a setup at the very top
                    const own =
                        estimate.played.find((bar) => size.position < bar.to) ??
                        estimate.played.at(-1);
                    return (
                        <Stack gap={4}>
                            <Flex h={64} gap={2} align='flex-end'>
                                {estimate.played.map((bar) => (
                                    <Box
                                        key={bar.from}
                                        flex={1}
                                        mih={2}
                                        h={`${(bar.games / most) * 100}%`}
                                        bdrs='sm'
                                        bg={
                                            bar === own
                                                ? `${WIN_COLOR}.5`
                                                : 'dark.4'
                                        }
                                    />
                                ))}
                            </Flex>
                            <Group justify='space-between'>
                                <Text size='xs' c='dimmed'>
                                    easier
                                </Text>
                                <Text size='xs' c='dimmed'>
                                    harder
                                </Text>
                            </Group>
                            {size.harderThan !== undefined && (
                                <Text>
                                    Harder than{' '}
                                    {Math.round(size.harderThan * 100)}% of the
                                    games played
                                </Text>
                            )}
                        </Stack>
                    );
                }}
            </WithEstimate>
        </Stack>
    );
};
