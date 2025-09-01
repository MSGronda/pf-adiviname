import React from 'react';
import { Paper, Text, Stack, Alert, Badge, Group, Loader } from '@mantine/core';
import { IconClock } from '@tabler/icons-react';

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
  console.log(selectedHints)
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
                <Text size="sm" mt="xs">
                    ¡Mantén la calma! Pronto comenzará la discusión.
                </Text>
            </Alert>

            <Paper shadow="sm" p="md" radius="md" withBorder style={{ maxWidth: '500px' }}>
                <Stack gap="xs" align="center">
                    <Group justify="space-between" align="center" w="100%">
                        <Text fw={700} size="md">
                            Ronda {round} de 5
                        </Text>
                        <Badge color="blue" size="lg">
                            {5 - round} ronda{5 - round !== 1 ? 's' : ''} restante
                            {5 - round !== 1 ? 's' : ''}
                        </Badge>
                    </Group>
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
