'use client';

import type React from 'react';

import { Button, Modal, Stack } from '@mantine/core';
import { IconChartBar } from '@tabler/icons-react';

import { ICON_SIZE_MD } from '@/components/common/icon-style';
import { useDifficultyContext } from '@/components/contexts/difficulty-context';

import { LobbySizeBars } from './lobby-size-bars';
import { EstimateSource } from './parts';
import { PlayedGames } from './played-games';
import { TenLobbies } from './ten-lobbies';

const QUESTION = 'How hard is this setup?';

/** A button, and the whole picture only once it is pressed. */
export const OnRequest: React.FC = () => {
    const { isRequested, setRequested } = useDifficultyContext();

    return (
        <>
            <Button
                variant='default'
                fullWidth
                leftSection={<IconChartBar {...ICON_SIZE_MD} />}
                onClick={() => setRequested(true)}
            >
                {QUESTION}
            </Button>
            <Modal
                opened={isRequested}
                onClose={() => setRequested(false)}
                title={QUESTION}
                size='lg'
                centered
            >
                <Stack gap='xl'>
                    <TenLobbies />
                    <LobbySizeBars />
                    <PlayedGames hidePlayers />
                    <EstimateSource />
                </Stack>
            </Modal>
        </>
    );
};
