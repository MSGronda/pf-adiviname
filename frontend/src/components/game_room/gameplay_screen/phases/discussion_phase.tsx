import { Alert, Box, Paper, Stack, Tabs, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { IconMessages } from '@tabler/icons-react';
import type React from 'react';
import type { GameCardProps } from '../../../../types/game';
import CardGrid from '../../../card_grid/card_grid';
import HintHistory from './hint_history';

interface DiscussionPhaseProps {
    currentHint: string;
    currentHintPair: { hint1: string; hint2: string } | null;
    round: number;
    cards: GameCardProps[];
    selectedHints: string[];
    deckHints: Array<{ hint1: string; hint2: string }>;
    mobileActiveTab?: string;
    onMobileTabChange?: (tab: string | null) => void;
}

const DiscussionPhase: React.FC<DiscussionPhaseProps> = ({
    currentHint,
    currentHintPair,
    round,
    cards,
    selectedHints,
    deckHints,
    mobileActiveTab = 'hints',
    onMobileTabChange,
}) => {
    console.log(currentHintPair);
    // console.log('DiscussionPhase: Received cards:', cards);
    // console.log('DiscussionPhase: Cards length:', cards?.length);
    // console.log('DiscussionPhase: First card:', cards?.[0]);

    const isMobile = useMediaQuery('(max-width: 768px)');

    if (isMobile) {
        return (
            <Stack gap="sm">
                <Tabs value={mobileActiveTab} onChange={onMobileTabChange} keepMounted={false}>
                    <Tabs.List grow>
                        <Tabs.Tab value="hints">Pistas</Tabs.Tab>
                        <Tabs.Tab value="cards">Cartas</Tabs.Tab>
                    </Tabs.List>
                    <Tabs.Panel value="hints">
                        <Stack gap="sm" mt="sm">
                            <HintHistory
                                selectedHints={selectedHints}
                                deckHints={deckHints}
                                currentRound={round}
                            />
                            <Alert
                                icon={<IconMessages size="1rem" />}
                                title="¡Tiempo de discusión!"
                                color="green"
                            >
                                <Text size="sm">
                                    El Game Master seleccionó la pista:{' '}
                                    <strong>"{currentHint}"</strong>
                                </Text>
                                <Text size="sm" mt="xs">
                                    Discute con tu equipo qué cartas NO coinciden con esta pista.
                                </Text>
                            </Alert>
                        </Stack>
                    </Tabs.Panel>
                    <Tabs.Panel value="cards">
                        <Box mt="sm">
                            <CardGrid
                                cards={cards}
                                selectedCardIds={new Set()}
                                onCardClick={() => {}}
                            />
                        </Box>
                    </Tabs.Panel>
                </Tabs>
            </Stack>
        );
    }

    return (
        <Stack gap="md">
            <HintHistory selectedHints={selectedHints} deckHints={deckHints} currentRound={round} />
            <Alert icon={<IconMessages size="1rem" />} title="¡Tiempo de discusión!" color="green">
                <Text size="sm">
                    El Game Master seleccionó la pista: <strong>"{currentHint}"</strong>
                </Text>
                <Text size="sm" mt="xs">
                    Discute con tu equipo qué cartas NO coinciden con esta pista.
                </Text>
            </Alert>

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
                <Text fw={700} size="lg" mb="md" ta={isMobile ? 'left' : 'center'}>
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
