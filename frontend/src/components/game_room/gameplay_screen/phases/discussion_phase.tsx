import React from 'react';
import { Text, Stack, Alert, Paper } from '@mantine/core';
import { IconMessages } from '@tabler/icons-react';
import CardGrid from '../../../card_grid/card_grid';
import HintHistory from './hint_history';
import type { GameCardProps } from '../../../../types/game';

interface DiscussionPhaseProps {
    currentHint: string;
    currentHintPair: { hint1: string; hint2: string } | null;
    round: number;
    cards: GameCardProps[];
    selectedHints: string[];
    deckHints: Array<{ hint1: string; hint2: string }>;
}

const DiscussionPhase: React.FC<DiscussionPhaseProps> = ({
    currentHint,
    currentHintPair,
    round,
    cards,
    selectedHints,
    deckHints,
}) => {
  console.log(currentHintPair)
  // console.log('DiscussionPhase: Received cards:', cards);
  // console.log('DiscussionPhase: Cards length:', cards?.length);
  // console.log('DiscussionPhase: First card:', cards?.[0]);

    return (
        <Stack gap="md">
            {/* Mostrar el historial completo de todas las hints seleccionadas */}
            <HintHistory selectedHints={selectedHints} deckHints={deckHints} currentRound={round} />
            <Alert icon={<IconMessages size="1rem" />} title="¡Tiempo de discusión!" color="green">
                <Text size="sm">
                    El Game Master seleccionó la pista: <strong>"{currentHint}"</strong>
                </Text>
                <Text size="sm" mt="xs">
                    Discute con tu equipo qué cartas NO coinciden con esta pista.
                </Text>
            </Alert>

            <Paper shadow="sm" p="md" radius="md" withBorder>
                <Text fw={700} size="lg" mb="md">
                    Cartas del mazo
                </Text>
                <CardGrid
                    cards={cards}
                    selectedCardIds={new Set()}
                    onCardClick={() => {}} // No hay funcionalidad de click en discussion phase
                />
            </Paper>
        </Stack>
    );
};

export default DiscussionPhase;
