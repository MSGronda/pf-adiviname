import React from 'react';
import { Text, Group, Box, Stack } from '@mantine/core';

interface HintDisplayProps {
    hintPair: { hint1: string; hint2: string };
    selectedHint: string;
    round: number;
}

const HintDisplay: React.FC<HintDisplayProps> = ({ hintPair, selectedHint, round }) => {
    const isHint1Selected = selectedHint === hintPair.hint1;
    const isHint2Selected = selectedHint === hintPair.hint2;
    console.log(round)

    return (
        <Group gap="md" align="center" justify="center">
            <Box
                p="sm"
                style={{
                    backgroundColor: '#f8f8f8',
                    borderRadius: '8px',
                    border: '1px solid #ddd',
                    opacity: 0.7,
                    transition: 'all 0.2s ease',
                    minWidth: '120px',
                    textAlign: 'center',
                }}
            >
                <Stack justify="center">
                    <Text
                        size="lg"
                        fw={isHint1Selected ? 700 : 400}
                        c={isHint1Selected ? '#2e7d32' : '#666'}
                        style={{ color: isHint1Selected ? ' #4caf50' : '#ddd' }}
                    >
                        {hintPair.hint1} {isHint1Selected && '✓'}
                    </Text>
                    <Text size="lg" c="dimmed" style={{ opacity: 0.4 }}>
                        ---------
                    </Text>
                    <Text
                        size="lg"
                        fw={isHint2Selected ? 700 : 400}
                        c={isHint2Selected ? '#2e7d32' : '#666'}
                        style={{ color: isHint2Selected ? ' #4caf50' : '#ddd' }}
                    >
                        {hintPair.hint2} {isHint2Selected && '✓'}
                    </Text>
                </Stack>
            </Box>
        </Group>
    );
};

export default HintDisplay;
