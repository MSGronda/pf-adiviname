import { Badge, Button, Group, Paper, Stack, Tabs, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { IconAlertTriangle, IconCheck, IconStar, IconTrophy, IconX } from '@tabler/icons-react';
import React from 'react';
import CardGrid from '../../../card_grid/card_grid';

interface GameEndPhaseProps {
    result: 'win' | 'loss' | 'inconclusive';
    secretCardId: string;
    deck: any;
    discardedCards: string[];
    onPlayAgain: () => void;
    isAdmin: boolean;
}

const GameEndPhase: React.FC<GameEndPhaseProps> = ({
    result,
    secretCardId,
    deck,
    discardedCards,
    onPlayAgain,
    isAdmin,
}) => {
    console.log('GameEndPhase: Props received:', { result, secretCardId, deck, discardedCards });
    const isVictory = result === 'win';
    const isInconclusive = result === 'inconclusive';
    console.log('GameEndPhase: isVictory:', isVictory);
    const secretCard = deck?.cards.find((card: any) => card.id === secretCardId);
    console.log('GameEndPhase: secretCard found:', secretCard);
    const remainingCards =
        deck?.cards.filter((card: any) => !discardedCards.includes(card.id)) || [];
    
    const isMobile = useMediaQuery('(max-width: 768px)');

    if (isMobile) {
        return (
            <Stack gap="sm" style={{ width: '100%', maxWidth: '100vw' }}>
                <Paper 
                    shadow="sm" 
                    p="md" 
                    radius="md" 
                    withBorder
                    style={{ 
                        width: '100%',
                        background: `linear-gradient(135deg, ${
                            isVictory ? 'var(--mantine-color-green-0)' :
                            isInconclusive ? 'var(--mantine-color-yellow-0)' : 'var(--mantine-color-red-0)'
                        } 0%, ${
                            isVictory ? 'var(--mantine-color-green-1)' :
                            isInconclusive ? 'var(--mantine-color-yellow-1)' : 'var(--mantine-color-red-1)'
                        } 100%)`,
                        border: `2px solid ${
                            isVictory ? 'var(--mantine-color-green-4)' :
                            isInconclusive ? 'var(--mantine-color-yellow-4)' : 'var(--mantine-color-red-4)'
                        }`
                    }}
                >
                    <Stack gap="sm">
                        <Group justify="center" align="center" gap="sm">
                            {isVictory ? <IconTrophy size="2rem" color="var(--mantine-color-green-6)" /> :
                             isInconclusive ? <IconAlertTriangle size="2rem" color="var(--mantine-color-yellow-6)" /> :
                             <IconX size="2rem" color="var(--mantine-color-red-6)" />}
                            <Stack gap={0} align="center">
                                <Text 
                                    fw={700} 
                                    size="lg"
                                    c={
                                        isVictory ? 'green.7' :
                                        isInconclusive ? 'yellow.7' : 'red.7'
                                    }
                                >
                                    {isVictory
                                        ? '¡Victoria!'
                                        : isInconclusive
                                        ? 'Partida inconclusa'
                                        : 'Derrota'}
                                </Text>
                                <Badge 
                                    color={
                                        isVictory ? 'green' :
                                        isInconclusive ? 'yellow' : 'red'
                                    } 
                                    size="sm"
                                    variant="filled"
                                >
                                    {isVictory
                                        ? 'Victoria'
                                        : isInconclusive
                                        ? 'Inconclusa'
                                        : 'Derrota'}
                                </Badge>
                            </Stack>
                        </Group>
                        

                        <Paper p="sm" radius="md" bg="white" style={{ border: '2px dashed var(--mantine-color-blue-4)' }}>
                            <Group justify="center" align="center" gap="xs" mb="xs">
                                <IconStar size="1.2rem" color="var(--mantine-color-blue-6)" />
                                <Text fw={700} size="sm" c="blue.6">
                                    Carta secreta
                                </Text>
                            </Group>
                            <Text
                                size="md"
                                fw={600}
                                ta="center"
                                c="dark.7"
                                p="xs"
                                bg="blue.0"
                                style={{ borderRadius: '8px', fontStyle: 'italic' }}
                            >
                                "{secretCard?.text}"
                            </Text>
                        </Paper>
                    </Stack>
                </Paper>

                <Tabs 
                    defaultValue="deck-state" 
                    keepMounted={false}
                    style={{ width: '100%' }}
                >
                    <Tabs.List grow style={{ width: '100%' }}>
                        <Tabs.Tab value="deck-state">Estado del mazo</Tabs.Tab>
                        <Tabs.Tab value="game-summary">Resumen</Tabs.Tab>
                    </Tabs.List>
                    
                    <Tabs.Panel value="deck-state">
                        <Paper 
                            shadow="sm" 
                            p="sm" 
                            radius="md" 
                            withBorder 
                            mt="sm"
                            style={{ width: '100%', minHeight: '200px' }}
                        >
                            <Stack gap="md">
                                <div>
                                    <Text fw={600} size="sm" mb="xs" c="red">
                                        <IconX
                                            size="1rem"
                                            style={{ display: 'inline', marginRight: '0.5rem' }}
                                        />
                                        Cartas descartadas ({discardedCards.length})
                                    </Text>
                                    <CardGrid
                                        cards={
                                            deck?.cards
                                                .filter((card: any) => discardedCards.includes(card.id))
                                                .map((card: any) => ({
                                                    ...card,
                                                    isDiscarded: true,
                                                    voteCount: 0,
                                                    voters: null,
                                                })) || []
                                        }
                                        selectedCardIds={new Set()}
                                        onCardClick={() => {}}
                                    />
                                </div>

                                <div>
                                    <Text fw={600} size="sm" mb="xs" c="green">
                                        <IconCheck
                                            size="1rem"
                                            style={{ display: 'inline', marginRight: '0.5rem' }}
                                        />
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
                    </Tabs.Panel>

                    <Tabs.Panel value="game-summary">
                        <Paper 
                            shadow="sm" 
                            p="sm" 
                            radius="md" 
                            withBorder 
                            mt="sm"
                            style={{ width: '100%', minHeight: '200px' }}
                        >
                            <Text fw={700} size="sm" mb="xs">
                                Resumen del juego:
                            </Text>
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
                                    <strong>Resultado:</strong> {
                                        isVictory
                                            ? 'Victoria'
                                            : isInconclusive
                                            ? 'Inconclusa'
                                            : 'Derrota'
                                    }
                                </Text>
                            </Stack>
                        </Paper>
                    </Tabs.Panel>
                </Tabs>

                {isAdmin && (
                    <Group justify="center" gap="md" mt="sm">
                        <Button onClick={onPlayAgain}>Jugar otra vez</Button>
                    </Group>
                )}
            </Stack>
        );
    }

    return (
        <Stack gap="md" style={{width: '100%'}}>
            <Stack gap="md" align="center" style={{width: '100%'}}>
                <Paper 
                    shadow="md" 
                    p="sm" 
                    radius="md" 
                    withBorder
                    style={{ 
                        maxWidth: '800px',
                        width: '100%',
                        background: `linear-gradient(135deg, ${
                            isVictory ? 'var(--mantine-color-green-0)' :
                            isInconclusive ? 'var(--mantine-color-yellow-0)' : 'var(--mantine-color-red-0)'
                        } 0%, ${
                            isVictory ? 'var(--mantine-color-green-1)' :
                            isInconclusive ? 'var(--mantine-color-yellow-1)' : 'var(--mantine-color-red-1)'
                        } 100%)`,
                        border: `3px solid ${
                            isVictory ? 'var(--mantine-color-green-4)' :
                            isInconclusive ? 'var(--mantine-color-yellow-4)' : 'var(--mantine-color-red-4)'
                        }`
                    }}
                >
                    <Group gap="sm" justify="center" align="center" color="red">
                        <Group justify="center" align="center" gap="lg" py="xs">
                            {isVictory ? <IconTrophy size="2.5rem" color="var(--mantine-color-green-6)" /> :
                             isInconclusive ? <IconAlertTriangle size="2.5rem" color="var(--mantine-color-yellow-6)" /> :
                             <IconX size="2.5rem" color="var(--mantine-color-red-6)" />}
                            <Stack gap={0} align="center">
                                <Text 
                                    fw={700} 
                                    size="xl"
                                    c={
                                        isVictory ? 'green.7' :
                                        isInconclusive ? 'yellow.7' : 'red.7'
                                    }
                                >
                                    {isVictory
                                        ? '¡Victoria!'
                                        : isInconclusive
                                        ? 'Partida inconclusa'
                                        : 'Derrota'}
                                </Text>
                                <Badge 
                                    color={
                                        isVictory ? 'green' :
                                        isInconclusive ? 'yellow' : 'red'
                                    } 
                                    size="lg"
                                    variant="filled"
                                >
                                    {isVictory
                                        ? 'Victoria'
                                        : isInconclusive
                                        ? 'Inconclusa'
                                        : 'Derrota'}
                                </Badge>
                            </Stack>
                        </Group>
                        <Paper p="md" radius="md" bg="white" style={{ border: '3px dashed var(--mantine-color-blue-4)', maxWidth: '700px', margin: '0 auto' }}>
                            <Group justify="center" align="center" gap="sm">
                                <IconStar size="1.5rem" color="var(--mantine-color-blue-6)" />
                                <Text fw={700} size="lg" c="blue.6">
                                        Carta secreta
                                    </Text>
                                    <Text
                                    size="xl"
                                    fw={600}
                                    ta="center"
                                    c="dark.7"
                                    p="md"
                                    bg="blue.0"
                                    style={{ borderRadius: '12px', fontStyle: 'italic' }}
                                >
                                    "{secretCard?.text}"
                                </Text>
                            </Group>

                        </Paper>
                    </Group>
                </Paper>
            </Stack>

            <Group justify="center" align="stretch" gap="md">
                <Paper shadow="sm" p="md" radius="md" withBorder style={{ maxWidth: '500px', flex: '1' }}>
                    <Text fw={700} size="lg" mb="md">
                        Estado final del mazo
                    </Text>
                    <Stack gap="sm">
                        <div>
                            <Text fw={600} size="sm" mb="xs" c="red">
                                <IconX
                                    size="1rem"
                                    style={{ display: 'inline', marginRight: '0.5rem' }}
                                />
                                Cartas descartadas ({discardedCards.length})
                            </Text>
                            <CardGrid
                                cards={
                                    deck?.cards
                                        .filter((card: any) => discardedCards.includes(card.id))
                                        .map((card: any) => ({
                                            ...card,
                                            isDiscarded: true,
                                            voteCount: 0,
                                            voters: null,
                                        })) || []
                                }
                                selectedCardIds={new Set()}
                                onCardClick={() => {}}
                            />
                        </div>

                        <div>
                            <Text fw={600} size="sm" mb="xs" c="green">
                                <IconCheck
                                    size="1rem"
                                    style={{ display: 'inline', marginRight: '0.5rem' }}
                                />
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

                <Paper shadow="sm" p="md" radius="md" withBorder style={{ maxWidth: '300px', flex: '0 0 300px' }}>
                    <Text fw={700} size="lg" mb="md">
                        Resumen del juego
                    </Text>
                    <Stack gap="sm">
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
                            <strong>Resultado:</strong> {
                                isVictory
                                    ? 'Victoria'
                                    : isInconclusive
                                    ? 'Inconclusa'
                                    : 'Derrota'
                            }
                        </Text>
                    </Stack>
                </Paper>
            </Group>

            {isAdmin && (
                <Group justify="center" gap="md">
                    <Button onClick={onPlayAgain}>Jugar otra vez</Button>
                </Group>
            )}
        </Stack>
    );
};

export default GameEndPhase;
