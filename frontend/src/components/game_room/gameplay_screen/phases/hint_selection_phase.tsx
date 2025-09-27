import { Alert, Button, Group, Paper, Stack, Text } from '@mantine/core';
import { IconInfoCircle } from '@tabler/icons-react';
import React, { useState } from 'react';

interface HintSelectionPhaseProps {
    hints: Array<{ hint1: string; hint2: string }>;
    onSelectHint: (hint: string) => void;
    secretCardName: string | null;
    deck: any;
    round: number;
}

const HintSelectionPhase: React.FC<HintSelectionPhaseProps> = ({
    hints,
    onSelectHint,
    secretCardName,
    deck,
    round,
}) => {
  console.log(deck)
  const [selectedHint, setSelectedHint] = useState<string | null>(null);

    const handleHintSelect = (hint: string) => {
        setSelectedHint(hint);
    };

    const handleConfirm = () => {
        if (selectedHint) {
            onSelectHint(selectedHint);
        }
    };

    // Get the hint for current round (round 1 = hint 0, round 2 = hint 1, etc.)
    const currentHintPair = hints[round - 1];

    if (!currentHintPair) {
        return (
            <Stack gap="md">
                <Alert color="red">No hay pistas disponibles para esta ronda.</Alert>
            </Stack>
        );
    }

    return (
        <Stack gap="md">
            <Alert icon={<IconInfoCircle size="1rem" />} title="¡Eres el Game Master!" color="blue">
                <Text size="sm">
                    Tu carta secreta es: <strong>{secretCardName || 'Cargando...'}</strong>
                </Text>
                <Text size="sm" mt="xs" visibleFrom="sm">
                    Elige una de las dos opciones que mejor ayude a los demás jugadores a
                    identificar tu carta secreta.
                </Text>
            </Alert>

            <Paper shadow="sm" p="md" radius="md" withBorder maw={900} miw={{ base: 'auto', sm: 700 }} mx="auto">
                <Text fw={700} size="lg" mb="md">
                    Ronda {round} - Elige una opción:
                </Text>
                <Text size="md" mb="md" c="dimmed">
                    {currentHintPair.hint1} <strong>vs</strong> {currentHintPair.hint2}
                </Text>

                <Stack gap="xs" hiddenFrom="sm">
                    <Button
                        variant={selectedHint === currentHintPair.hint1 ? 'filled' : 'outline'}
                        onClick={() => handleHintSelect(currentHintPair.hint1)}
                        size="lg"
                        fullWidth
                        style={{ 
                            whiteSpace: 'normal',
                            height: 'auto',
                            minHeight: '48px',
                            padding: '12px 16px'
                        }}
                    >
                        {currentHintPair.hint1}
                    </Button>

                    <Button
                        variant={selectedHint === currentHintPair.hint2 ? 'filled' : 'outline'}
                        onClick={() => handleHintSelect(currentHintPair.hint2)}
                        size="lg"
                        fullWidth
                        style={{ 
                            whiteSpace: 'normal',
                            height: 'auto',
                            minHeight: '48px',
                            padding: '12px 16px'
                        }}
                    >
                        {currentHintPair.hint2}
                    </Button>
                </Stack>
                
                <Group gap="md" justify="center" visibleFrom="sm">
                    <Button
                        variant={selectedHint === currentHintPair.hint1 ? 'filled' : 'outline'}
                        onClick={() => handleHintSelect(currentHintPair.hint1)}
                        size="lg"
                        style={{ 
                            minWidth: '120px',
                            maxWidth: '280px',
                            whiteSpace: 'normal',
                            height: 'auto',
                            minHeight: '48px',
                            padding: '12px 16px'
                        }}
                    >
                        {currentHintPair.hint1}
                    </Button>

                    <Button
                        variant={selectedHint === currentHintPair.hint2 ? 'filled' : 'outline'}
                        onClick={() => handleHintSelect(currentHintPair.hint2)}
                        size="lg"
                        style={{ 
                            minWidth: '120px',
                            maxWidth: '280px',
                            whiteSpace: 'normal',
                            height: 'auto',
                            minHeight: '48px',
                            padding: '12px 16px'
                        }}
                    >
                        {currentHintPair.hint2}
                    </Button>
                </Group>

                <Stack hiddenFrom="sm">
                    <Button
                        onClick={handleConfirm}
                        disabled={!selectedHint}
                        fullWidth
                        mt="md"
                        size="lg"
                    >
                        Confirmar selección
                    </Button>
                </Stack>

                <Group justify="center" visibleFrom="sm">
                    <Button
                        onClick={handleConfirm}
                        disabled={!selectedHint}
                        mt="md"
                        size="lg"
                        style={{ minWidth: '200px' }}
                    >
                        Confirmar selección
                    </Button>
                </Group>
            </Paper>
        </Stack>
    );
};

export default HintSelectionPhase;
