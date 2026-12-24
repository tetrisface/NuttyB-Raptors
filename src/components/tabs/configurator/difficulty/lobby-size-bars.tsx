'use client';

import type React from 'react';

import {
    Box,
    Flex,
    Group,
    Stack,
    Text,
    Tooltip,
    UnstyledButton,
} from '@mantine/core';

import { LabelWithTooltip } from '@/components/common/label-with-tooltip';
import { useDifficultyContext } from '@/components/contexts/difficulty-context';
import { formatWinChance } from '@/lib/difficulty/estimate';

import { WIN_CHANCE_HELP, WIN_COLOR, WithEstimate } from './parts';

/** The win chance at every lobby size, one bar per number of players. */
export const LobbySizeBars: React.FC = () => {
    const { seats, setChosenPlayers } = useDifficultyContext();

    return (
        <Stack gap='xs'>
            <Text fw={500} component='div'>
                <LabelWithTooltip
                    label='Win chance by lobby size'
                    tooltip={`${WIN_CHANCE_HELP} Pick a bar to use that lobby size everywhere on the page.`}
                />
            </Text>
            <WithEstimate>
                {(estimate, chosen) => {
                    // The tallest bar nearly fills the height, whatever its chance
                    const top = Math.max(
                        0.1,
                        ...estimate.sizes.map((size) => size.winChance)
                    );
                    return (
                        <Group gap={4} wrap='nowrap' align='stretch'>
                            {estimate.sizes.map((size) => (
                                <Tooltip
                                    key={size.players}
                                    label={`${size.players} ${size.players === 1 ? 'player' : 'players'}: about ${formatWinChance(size.winChance)}${size.uncertain ? '. Few games were played at this size, so this is a rough guess.' : ''}`}
                                >
                                    <UnstyledButton
                                        flex={1}
                                        miw={0}
                                        aria-pressed={size === chosen}
                                        onClick={() =>
                                            setChosenPlayers(
                                                size.players === seats
                                                    ? undefined
                                                    : size.players
                                            )
                                        }
                                    >
                                        <Stack gap={4}>
                                            <Text size='xs' ta='center'>
                                                {Math.round(
                                                    size.winChance * 100
                                                )}
                                            </Text>
                                            <Flex h={64} align='flex-end'>
                                                <Box
                                                    w='100%'
                                                    mih={2}
                                                    h={`${(size.winChance / top) * 100}%`}
                                                    bdrs='sm'
                                                    bg={
                                                        size === chosen
                                                            ? `${WIN_COLOR}.5`
                                                            : `${WIN_COLOR}.9`
                                                    }
                                                    opacity={
                                                        size.uncertain ? 0.5 : 1
                                                    }
                                                />
                                            </Flex>
                                            <Text
                                                size='xs'
                                                ta='center'
                                                c={
                                                    size === chosen
                                                        ? undefined
                                                        : 'dimmed'
                                                }
                                            >
                                                {size.players}
                                            </Text>
                                        </Stack>
                                    </UnstyledButton>
                                </Tooltip>
                            ))}
                        </Group>
                    );
                }}
            </WithEstimate>
            <Text size='xs' c='dimmed'>
                Top row: win chance in percent. Bottom row: players in the
                lobby.
            </Text>
        </Stack>
    );
};
