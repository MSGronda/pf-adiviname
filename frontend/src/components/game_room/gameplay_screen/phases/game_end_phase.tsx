import React from 'react';
import { Paper, Text, Stack, Alert, Badge, Group, Button } from '@mantine/core';
import { IconTrophy, IconX, IconCheck, IconStar } from '@tabler/icons-react';
import CardGrid from '../../../card_grid/card_grid';
import type { GameCardProps } from '../../../../types/game';

interface GameEndPhaseProps {
  result: 'win' | 'loss';
  secretCardId: string;
  deck: any;
  discardedCards: string[];
  onBackToLobby: () => void;
  onPlayAgain: () => void;
}

const GameEndPhase: React.FC<GameEndPhaseProps> = ({
  result,
  secretCardId,
  deck,
  discardedCards,
  onBackToLobby,
  onPlayAgain,
}) => {
  const isVictory = result === 'win';
  const secretCard = deck?.cards.find((card: any) => card.id === secretCardId);
  const remainingCards = deck?.cards.filter((card: any) => !discardedCards.includes(card.id)) || [];

  return (
    <Stack gap="md">
      <Alert 
        icon={isVictory ? <IconTrophy size="1rem" /> : <IconX size="1rem" />}
        title={isVictory ? "¡Victoria!" : "Derrota"}
        color={isVictory ? "green" : "red"}
      >
        <Text size="sm">
          {isVictory 
            ? "¡Felicitaciones! Han logrado descartar todas las cartas incorrectas."
            : "La carta secreta fue descartada. Mejor suerte la próxima vez."
          }
        </Text>
      </Alert>

      <Paper shadow="sm" p="md" radius="md" withBorder>
        <Stack gap="xs">
          <Group justify="space-between" align="center">
            <Text fw={700} size="md">Fin del juego</Text>
            <Badge color={isVictory ? "green" : "red"} size="lg">
              {isVictory ? "Victoria" : "Derrota"}
            </Badge>
          </Group>
        </Stack>
      </Paper>

      <Paper shadow="sm" p="md" radius="md" withBorder>
        <Text fw={700} size="lg" mb="md" c="blue">
          <IconStar size="1rem" style={{ display: 'inline', marginRight: '0.5rem' }} />
          Carta secreta
        </Text>
        <Text size="lg" fw={500} ta="center" p="md" bg="blue.0" style={{ borderRadius: '8px' }}>
          {secretCard?.text}
        </Text>
      </Paper>

      <Paper shadow="sm" p="md" radius="md" withBorder>
        <Text fw={700} size="lg" mb="md">
          Estado final del mazo
        </Text>
        <Stack gap="md">
          <div>
            <Text fw={600} size="sm" mb="xs" c="red">
              <IconX size="1rem" style={{ display: 'inline', marginRight: '0.5rem' }} />
              Cartas descartadas ({discardedCards.length})
            </Text>
            <CardGrid
              cards={deck?.cards.filter((card: any) => discardedCards.includes(card.id)).map((card: any) => ({
                ...card,
                isDiscarded: true,
                voteCount: 0,
                voters: null,
              })) || []}
              selectedCardIds={new Set()}
              onCardClick={() => {}}
            />
          </div>
          
          <div>
            <Text fw={600} size="sm" mb="xs" c="green">
              <IconCheck size="1rem" style={{ display: 'inline', marginRight: '0.5rem' }} />
              Cartas restantes ({remainingCards.length})
            </Text>
            <CardGrid
              cards={remainingCards.map((card: any) => ({
                ...card,
                isDiscarded: false,
                voteCount: 0,
                voters: null,
              }))}
              selectedCardIds={new Set()}
              onCardClick={() => {}}
            />
          </div>
        </Stack>
      </Paper>

      <Paper shadow="sm" p="md" radius="md" withBorder>
        <Text fw={700} size="sm" mb="xs">Resumen del juego:</Text>
        <Stack gap="xs">
          <Text size="sm">
            <strong>Mazo:</strong> {deck?.title} ({deck?.theme})
          </Text>
          <Text size="sm">
            <strong>Total de cartas:</strong> {deck?.cards.length}
          </Text>
          <Text size="sm">
            <strong>Cartas descartadas:</strong> {discardedCards.length}
          </Text>
          <Text size="sm">
            <strong>Cartas restantes:</strong> {remainingCards.length}
          </Text>
          <Text size="sm">
            <strong>Resultado:</strong> {isVictory ? "Victoria" : "Derrota"}
          </Text>
        </Stack>
      </Paper>

      <Group justify="center" gap="md">
        <Button variant="outline" onClick={onBackToLobby}>
          Volver al lobby
        </Button>
        <Button onClick={onPlayAgain}>
          Jugar otra vez
        </Button>
      </Group>
    </Stack>
  );
};

export default GameEndPhase; 