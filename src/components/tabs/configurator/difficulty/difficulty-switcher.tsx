'use client';

import type React from 'react';

import {
    Affix,
    Badge,
    Group,
    NativeSelect,
    Paper,
    Stack,
    Text,
} from '@mantine/core';

import { useDifficultyContext } from '@/components/contexts/difficulty-context';
import {
    DIFFICULTY_VARIANTS,
    parseDifficultyVariant,
} from '@/lib/difficulty/variants';

/**
 * Prototype control, not part of any variant: switches between the ways the
 * page can show a difficulty estimate, so they can be compared in place.
 */
export const DifficultySwitcher: React.FC = () => {
    const { variant, setVariant } = useDifficultyContext();
    const active = DIFFICULTY_VARIANTS.find(({ id }) => id === variant);

    return (
        <Affix position={{ bottom: 16, left: 16 }}>
            <Paper withBorder shadow='md' p='sm' w={280}>
                <Stack gap={6}>
                    <Group gap='xs'>
                        <Badge color='yellow' variant='light'>
                            Prototype
                        </Badge>
                        <Text size='sm' fw={500}>
                            Difficulty estimate
                        </Text>
                    </Group>
                    <NativeSelect
                        size='xs'
                        aria-label='Difficulty estimate variant'
                        value={variant}
                        onChange={(event) => {
                            const next = parseDifficultyVariant(
                                event.currentTarget.value
                            );
                            if (next) setVariant(next);
                        }}
                        data={DIFFICULTY_VARIANTS.map(({ id, label }) => ({
                            value: id,
                            label,
                        }))}
                    />
                    <Text size='xs' c='dimmed'>
                        {active?.description}
                    </Text>
                </Stack>
            </Paper>
        </Affix>
    );
};
