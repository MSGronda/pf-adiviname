import { Group, Paper, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import type React from 'react';
import HintDisplay from './hint_display';

interface HintHistoryProps {
    selectedHints: string[];
    deckHints: Array<{ hint1: string; hint2: string }>;
    currentRound: number;
}

const HintHistory: React.FC<HintHistoryProps> = ({ selectedHints, deckHints, currentRound }) => {
    console.log(currentRound);
    const isMobile = useMediaQuery('(max-width: 768px)');
    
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
        <Paper 
            shadow="xs" 
            p="xs" 
            radius="md" 
            withBorder
            style={{ 
                width: isMobile ? '100%' : 'fit-content', 
                margin: isMobile ? 0 : '0 auto'
            }}
        >
            <Group justify="space-between" align="center" mb="xs">
                <Text size="sm" fw={700} c="blue">
                    Pistas
                </Text>
            </Group>

            <Group gap="sm">
                {completedRounds.map(roundData => (
                    <HintDisplay
                        key={roundData.round}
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
