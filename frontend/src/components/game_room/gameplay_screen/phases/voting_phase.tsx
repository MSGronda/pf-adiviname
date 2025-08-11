import React, { useState, useEffect } from 'react';
import { Paper, Text, Stack, Alert } from '@mantine/core';
import { IconCheckbox } from '@tabler/icons-react';
import CardGrid from '../../../card_grid/card_grid';
import HintDisplay from './hint_display';
import HintHistory from './hint_history';
import type { GameCardProps } from '../../../../types/game';

interface VotingPhaseProps {
  cards: GameCardProps[];
  currentHint: string;
  currentHintPair: {hint1: string, hint2: string} | null;
  round: number;
  onVoteCard: (cardId: string, selected: boolean) => void;
  yourVotes: string[] | null;
  votes: Record<string, string[]>;
  isGameMaster?: boolean;
  selectedHints: string[];
  deckHints: Array<{hint1: string, hint2: string}>;
}

const VotingPhase: React.FC<VotingPhaseProps> = ({
  cards,
  currentHint,
  currentHintPair,
  round,
  onVoteCard,
  yourVotes,
  votes,
  isGameMaster = false,
  selectedHints,
  deckHints,
}) => {
  // console.log('VotingPhase: Received cards:', cards);
  // console.log('VotingPhase: Cards length:', cards?.length);
  // console.log('VotingPhase: First card:', cards?.[0]);
  // console.log('VotingPhase: yourVotes:', yourVotes);
  // console.log('VotingPhase: votes:', votes);
  // console.log('VotingPhase: isGameMaster:', isGameMaster);

  const [selectedCardIds, setSelectedCardIds] = useState<Set<string>>(
    new Set(yourVotes || [])
  );

  // Sync selectedCardIds with yourVotes when it changes (e.g., on reconnect)
  useEffect(() => {
    console.log('VotingPhase: Syncing selectedCardIds with yourVotes:', yourVotes);
    setSelectedCardIds(new Set(yourVotes || []));
  }, [yourVotes]);

  const handleCardClick = (cardId: string) => {
    console.log('VotingPhase: Card clicked:', cardId);
    const newSelected = new Set(selectedCardIds);
    if (newSelected.has(cardId)) {
      newSelected.delete(cardId);
      onVoteCard(cardId, false);
    } else {
      newSelected.add(cardId);
      onVoteCard(cardId, true);
    }
    setSelectedCardIds(newSelected);
  };

  // Calculate vote counts for each card
  const cardsWithVotes = cards.map(card => {
    const voteCount = Object.values(votes).reduce((count, playerVotes) => {
      return count + (playerVotes.includes(card.id) ? 1 : 0);
    }, 0);
    
    const voters = Object.entries(votes)
      .filter(([_, playerVotes]) => playerVotes.includes(card.id))
      .map(([nickname]) => nickname);
    
    console.log(`VotingPhase: Card ${card.id} (${card.text}) - voteCount: ${voteCount}, voters:`, voters);
    
    return {
      ...card,
      voteCount,
      voters
    };
  });

  return (
    <Stack gap="md">
      {/* Mostrar el historial completo de todas las hints seleccionadas */}
      <HintHistory
        selectedHints={selectedHints}
        deckHints={deckHints}
        currentRound={round}
      />
      {isGameMaster ? (
        <Alert 
          icon={<IconCheckbox size="1rem" />} 
          title="Eres el Game Master"
          color="blue"
        >
          <Text size="sm">
            Como Game Master, no puedes votar cartas. Observa cómo votan los demás jugadores.
          </Text>
        </Alert>
      ) : (
        <Alert 
          icon={<IconCheckbox size="1rem" />} 
          title="¡Hora de votar!"
          color="orange"
        >
          <Text size="sm">
            Pista actual: <strong>"{currentHint}"</strong>
          </Text>
          <Text size="sm" mt="xs">
            Selecciona las cartas que crees que NO coinciden con la pista.
          </Text>
        </Alert>
      )}

      <Paper shadow="sm" p="md" radius="md" withBorder>
        <Text fw={700} size="lg" mb="md">Cartas del mazo</Text>
        <CardGrid
          cards={cardsWithVotes}
          selectedCardIds={selectedCardIds}
          onCardClick={handleCardClick}
          disabled={isGameMaster}
        />
      </Paper>

      <Paper shadow="sm" p="md" radius="md" withBorder>
        <Text fw={700} size="sm" mb="xs">Votos actuales:</Text>
        <Stack gap="xs">
          {Object.entries(votes).map(([nickname, cardIds]) => (
            <Text key={nickname} size="sm" c="dimmed">
              <strong>{nickname}:</strong> {cardIds.length} carta{cardIds.length !== 1 ? 's' : ''} seleccionada{cardIds.length !== 1 ? 's' : ''}
            </Text>
          ))}
        </Stack>
      </Paper>
    </Stack>
  );
};

export default VotingPhase; 