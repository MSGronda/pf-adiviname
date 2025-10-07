import { Alert, Loader, Paper, Stack, Text } from '@mantine/core';
import { IconClock } from '@tabler/icons-react';
import React from 'react';

interface WaitingForHintPhaseProps {
    gameMasterNickname: string;
    round: number;
    selectedHints: string[]; // Changed from Array<{hint1: string, hint2: string}> to string[]
}

const WaitingForHintPhase: React.FC<WaitingForHintPhaseProps> = ({
    gameMasterNickname,
    round,
    selectedHints,
}) => {
  console.log(round, selectedHints)
    return (
        <Stack gap="md" align="center" justify="center" h="100%">
            <Alert
                icon={<IconClock size="1rem" />}
                title="Esperando pista del Game Master"
                color="blue"
                style={{ maxWidth: '500px' }}
            >
                <Text size="sm">
                    El Game Master <strong>{gameMasterNickname}</strong> está seleccionando una
                    pista.
                </Text>
                <Text size="sm" mt="xs" visibleFrom="sm">
                    ¡Mantén la calma! Pronto comenzará la discusión.
                </Text>
            </Alert>

            <Paper shadow="sm" p="md" radius="md" withBorder style={{ maxWidth: '500px' }}>
                <Stack gap="xs" align="center">
                    <Loader size="md" />
                    <Text size="sm" c="dimmed" ta="center">
                        Preparando nueva pista...
                    </Text>
                </Stack>
            </Paper>
        </Stack>
    );
};

export default WaitingForHintPhase;
