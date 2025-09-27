import { Alert, Badge, Group, Paper, Stack, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { IconCheck, IconTrophy, IconX } from '@tabler/icons-react';
import type React from 'react';
import CardGrid from '../../../card_grid/card_grid';

interface RoundResultsPhaseProps {
    discardedCards: string[];
    totalVotes: Record<string, number>;
    quorum: number;
    deck: any;
    round: number;
    onNextRound: () => void;
}

const RoundResultsPhase: React.FC<RoundResultsPhaseProps> = ({
    discardedCards,
    totalVotes,
    quorum,
    deck,
    round,
    onNextRound,
}) => {
  console.log(onNextRound)
    const isMobile = useMediaQuery('(max-width: 768px)');
    // Mark discarded cards
    const cardsWithResults =
        deck?.cards.map((card: any) => ({
            ...card,
            isDiscarded: discardedCards.includes(card.id),
            voteCount: totalVotes[card.id] || 0,
            voters: null,
        })) || [];

    const discardedCardsData = cardsWithResults.filter((card: any) => card.isDiscarded);

    // Get cards that were voted but didn't reach quorum
    const votedButNotDiscarded = cardsWithResults.filter((card: any) => {
        const voteCount = totalVotes[card.id] || 0;
        return voteCount > 0 && !card.isDiscarded;
    });

    return (
        <Stack gap="md">
            {/* 1. Ronda X */}
            <Paper 
                shadow="sm" 
                p="md" 
                radius="md" 
                withBorder
                style={{ 
                    width: isMobile ? '100%' : 'fit-content', 
                    margin: isMobile ? 0 : '0 auto'
                }}
            >
                <Stack gap="xs">
                    <Group justify="space-between" align="center">
                        <Text fw={700} size="lg">
                            Ronda {round}
                        </Text>
                        <Badge color="purple" size="lg">
                            {round < 5 ? `${5 - round} rondas restantes` : 'Última ronda'}
                        </Badge>
                    </Group>
                </Stack>
            </Paper>

            {/* 2. Resultados de la ronda */}
            <Alert icon={<IconTrophy size="1rem" />} title="Resultados de la ronda" color="purple">
                <Text size="sm">
                    Se descartaron <strong>{discardedCards.length}</strong> cartas
                </Text>
                <Text size="sm" mt="xs">
                    Quorum requerido: <strong>{quorum}</strong> votos
                </Text>
            </Alert>

            {/* 3. Cartas descartadas */}
            {discardedCards.length > 0 && (
                <Paper 
                    shadow="sm" 
                    p="md" 
                    radius="md" 
                    withBorder
                    style={{ 
                        width: isMobile ? '100%' : 'fit-content', 
                        margin: isMobile ? 0 : '0 auto'
                    }}
                >
                    <Text fw={700} size="lg" mb="md" c="red">
                        <IconX size="1rem" style={{ display: 'inline', marginRight: '0.5rem' }} />
                        Cartas descartadas ({discardedCards.length})
                    </Text>
                    <CardGrid
                        cards={discardedCardsData}
                        selectedCardIds={new Set()}
                        onCardClick={() => {}}
                    />
                </Paper>
            )}

            {/* 4. Cartas votadas sin quorum */}
            {votedButNotDiscarded.length > 0 && (
                <Paper 
                    shadow="sm" 
                    p="md" 
                    radius="md" 
                    withBorder
                    style={{ 
                        width: isMobile ? '100%' : 'fit-content', 
                        margin: isMobile ? 0 : '0 auto'
                    }}
                >
                    <Text fw={700} size="lg" mb="md" c="orange">
                        <IconCheck
                            size="1rem"
                            style={{ display: 'inline', marginRight: '0.5rem' }}
                        />
                        Cartas votadas sin quorum ({votedButNotDiscarded.length})
                    </Text>
                    <CardGrid
                        cards={votedButNotDiscarded}
                        selectedCardIds={new Set()}
                        onCardClick={() => {}}
                    />
                </Paper>
            )}

            {/* 5. Resumen de votos */}
            <Paper 
                shadow="sm" 
                p="md" 
                radius="md" 
                withBorder 
                visibleFrom="sm"
                style={{ 
                    width: isMobile ? '100%' : 'fit-content', 
                    margin: isMobile ? 0 : '0 auto'
                }}
            >
                <Text fw={700} size="lg" mb="md">
                    Resumen de votos
                </Text>
                <Stack gap="xs">
                    {Object.entries(totalVotes).map(([cardId, votes]) => {
                        const card = deck?.cards.find((c: any) => c.id === cardId);
                        const wasDiscarded = discardedCards.includes(cardId);
                        return (
                            <Group key={cardId} justify="space-between">
                                <Text size="sm" style={{ flex: 1 }}>
                                    {card?.text}
                                </Text>
                                <Group gap="xs">
                                    <Text size="sm" fw={500}>
                                        {votes} votos
                                    </Text>
                                    <Badge color={wasDiscarded ? 'red' : 'gray'} size="sm">
                                        {wasDiscarded ? 'Descartada' : 'Mantenida'}
                                    </Badge>
                                </Group>
                            </Group>
                        );
                    })}
                </Stack>
            </Paper>
        </Stack>
    );
};

export default RoundResultsPhase;
