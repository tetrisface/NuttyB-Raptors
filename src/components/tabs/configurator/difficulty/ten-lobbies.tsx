'use client';

import type React from 'react';

import { Group, Stack, Text } from '@mantine/core';
import { IconCircle, IconCircleFilled } from '@tabler/icons-react';

import { LabelWithTooltip } from '@/components/common/label-with-tooltip';
import { describeWinsInTen, winsInTen } from '@/lib/difficulty/estimate';

import {
    PlayersSelect,
    WIN_CHANCE_HELP,
    WIN_COLOR,
    WithEstimate,
} from './parts';

const LOBBIES = Array.from({ length: 10 }, (_, i) => i);

/** Ten lobbies as ten dots, the winners filled: no percentage to read. */
export const TenLobbies: React.FC = () => (
    <Stack gap='xs'>
        <Group justify='space-between'>
            <Text fw={500} component='div'>
                <LabelWithTooltip
                    label='Out of ten lobbies like this'
                    tooltip={WIN_CHANCE_HELP}
                />
            </Text>
            <PlayersSelect />
        </Group>
        <WithEstimate>
            {(_, size) => (
                <Group gap='md'>
                    <Group gap={2} aria-hidden='true'>
                        {LOBBIES.map((lobby) =>
                            lobby < winsInTen(size.winChance) ? (
                                <IconCircleFilled
                                    key={lobby}
                                    size={20}
                                    color={`var(--mantine-color-${WIN_COLOR}-5)`}
                                />
                            ) : (
                                <IconCircle
                                    key={lobby}
                                    size={20}
                                    color='var(--mantine-color-dimmed)'
                                />
                            )
                        )}
                    </Group>
                    <Text>{describeWinsInTen(size.winChance)}</Text>
                </Group>
            )}
        </WithEstimate>
    </Stack>
);
