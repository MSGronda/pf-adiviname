import React from 'react';
import { Stack, Text, Paper, Box, Group, Badge } from '@mantine/core';
import { IconCheck } from '@tabler/icons-react';
import HintDisplay from './hint_display';

interface HintHistoryProps {
    selectedHints: string[];
    deckHints: Array<{ hint1: string; hint2: string }>;
    currentRound: number;
}

const HintHistory: React.FC<HintHistoryProps> = ({ selectedHints, deckHints, currentRound }) => {
    // Filtrar solo las rondas que ya tienen hint seleccionada
    const completedRounds = selectedHints
        .map((hint, index) => ({
            round: index + 1,
            selectedHint: hint,
            hintPair: deckHints[index],
        }))
        .filter(roundData => roundData.selectedHint && roundData.hintPair);

    if (completedRounds.length === 0) {
        return null;
    }

    return (
        <Paper shadow="xs" p="md" radius="md" withBorder>
            <Group justify="space-between" align="center" mb="md">
                <Text size="lg" fw={700} c="blue">
                    Pistas
                </Text>
            </Group>

            <Group gap="lg">
                {completedRounds.map(roundData => (
                    <HintDisplay
                        hintPair={roundData.hintPair}
                        selectedHint={roundData.selectedHint}
                        round={roundData.round}
                    />
                ))}
            </Group>
        </Paper>
    );
};

export default HintHistory;
