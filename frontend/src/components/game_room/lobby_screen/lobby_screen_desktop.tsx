import { ActionIcon, Button, Divider, Modal, Tabs, Text, Tooltip } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { IconArrowsExchange, IconCheck, IconCopy, IconInfoCircle, IconX } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import type { DeckDTO } from '../../../services/dtos/deck_dtos';
import { useSocket } from '../../../web_sockets/socketProvider';
import { WSEvents } from '../../../web_sockets/WSEvents';
import ChangeDeckModal from '../../change_deck/change_deck';
import { DeckCard } from '../../deck_card/deck_card';
import SimpleHeader from '../../simple_header/simple_header';
import LobbyUserList from '../../user_lobby_item/lobby_user_list';
import type { LobbyUser } from '../../user_lobby_item/user_lobby_item';
import Chat from '../chat/chat';
import InstructionsSlideshow from '../instructions_slideshow/instructions_slideshow';
import { defaultInstructionSlides } from '../instructions_slideshow/slides';
import styles from './lobby_screen_desktop.module.css';

interface LobbyDesktopProps {
    code: string;
    users: LobbyUser[];
    deck: DeckDTO;
    onStartGame: () => void;
    onLeaveGame: () => void;
    onKickPlayer: (socketId: string) => void;
    reconnectInfo: { timeLeft: number; reason: string; visible: boolean };
}

const LobbyScreenDesktop: React.FC<LobbyDesktopProps> = ({
    code,
    users,
    deck,
    onStartGame,
    onLeaveGame,
    onKickPlayer,
    reconnectInfo
}) => {
    const currentUser = users.find(user => user.isPlayer);
    const isAdmin = currentUser?.isAdmin;
    const [showCopiedTooltip, setShowCopiedTooltip] = useState(false);
    const [showInstructions, setShowInstructions] = useState(false);
    const isWideDesktop = useMediaQuery('(min-width: 1350px)');
    const socket = useSocket();

    const [changeDeckModalOpen, setChangeDeckModalOpen] = useState(false);
    const [selectedDeck, setSelectedDeck] = useState<DeckDTO | null>(deck);

    // Open instructions modal upon joining the lobby
    useEffect(() => {
        setShowInstructions(true);
    }, []);

    const copyToClipboard = async () => {
        try {
            await navigator.clipboard.writeText(code);
            setShowCopiedTooltip(true);
            setTimeout(() => setShowCopiedTooltip(false), 2000);
        } catch (err) {
            console.error('Failed to copy code to clipboard:', err);
        }
    };

    useEffect(() => {
        // To update selected deck when the game room is created
        setSelectedDeck(deck);
    }, [deck]);

    const handleDeckSelected = (deck: DeckDTO) => {
        setSelectedDeck(deck);
        socket.emit(WSEvents.CHANGE_DECK, { deckId: deck.id });
    };

    return (
        <>
            {/* Reconnect notification banner */}
            {reconnectInfo.visible && (
                <div
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        width: '100vw',
                        zIndex: 2000,
                        background: '#fffbe6',
                        borderBottom: '2px solid #ffe066',
                        padding: '16px 0',
                        textAlign: 'center',
                    }}
                >
                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
                        <IconInfoCircle color="#f59f00" />
                        <Text fw={600} c="orange">
                            {reconnectInfo.reason} &mdash; Esperando reconexión... ({reconnectInfo.timeLeft}s)
                        </Text>
                    </div>
                </div>
            )}

            <ChangeDeckModal
                isOpen={changeDeckModalOpen}
                onClose={() => setChangeDeckModalOpen(false)}
                onDeckSelected={handleDeckSelected}
                currentDeckId={selectedDeck?.id}
            />

            <SimpleHeader rightTitle="Sala de espera" centerTitle />

            <div className={styles.content}>
                <div className={styles.texts}>
                    <div className={styles.code_container}>
                        <div className={styles.code_chip}>
                            <span className={styles.code_label}>Código: {code}</span>
                            <Tooltip
                                label={showCopiedTooltip ? '¡Copiado!' : 'Copiar código'}
                                withArrow
                            >
                                <Button
                                    variant="subtle"
                                    size="lg"
                                    onClick={copyToClipboard}
                                    className={styles.copy_button}
                                >
                                    <IconCopy size={20} />
                                </Button>
                            </Tooltip>
                        </div>
                    </div>



                    
                </div>

                <div className={styles.main_section}>
                    <div className={styles.deck_selection_container}>
                        <div className={styles.actions_row}>
                            {isAdmin && (
                                <Button
                                    onClick={onStartGame}
                                    className={styles.start_button}
                                    disabled={users.length < 2}
                                >
                                    <IconCheck size={18} style={{ marginRight: 6 }} />
                                    Iniciar Juego
                                </Button>
                            )}
                            <Button
                                onClick={onLeaveGame}
                                className={styles.leave_button}
                                color="red"
                                variant="outline"
                            >
                                <IconX size={18} style={{ marginRight: 6 }} />
                                {isAdmin ? 'Terminar sala' : 'Abandonar sala'}
                            </Button>
                        </div>
                        <Divider size={2} style={{ width: '100%', borderTopColor: '#DC4925' }} />
                        <div className={styles.row}>
                            <DeckCard
                                id={deck.id}
                                title={deck.title}
                                theme={deck.theme}
                                cards={deck.cards}
                                hints={deck.hints}
                                compact={true}
                            />
                            {isAdmin && (
                                <Button
                                    onClick={() => setChangeDeckModalOpen(true)}
                                    className={styles.change_deck_button}
                                >
                                    <IconArrowsExchange size={18} style={{ marginRight: 6 }} />
                                    Cambiar Mazo
                                </Button>
                            )}
                        </div>
                    </div>
                    <div className={styles.info}>
                        {isWideDesktop ? (
                            <div className={styles.side_by_side_container}>
                                <div className={styles.players_column}>
                                    <LobbyUserList users={users} isCurrentUserAdmin={isAdmin} onKickPlayer={onKickPlayer} />
                                </div>
                                <div className={styles.chat_column}>
                                    <Chat nickname={currentUser?.nickname || 'Anónimo'} />
                                </div>
                            </div>
                        ) : (
                            <div className={styles.tabs_and_instructions}>
                                <div className={styles.tabs_container}>
                                    <Tabs defaultValue="players" keepMounted={false}>
                                        <Tabs.List grow>
                                            <Tabs.Tab value="players">
                                                Jugadores ({users.length})
                                            </Tabs.Tab>
                                            <Tabs.Tab value="chat">Chat</Tabs.Tab>
                                        </Tabs.List>
                                        <Tabs.Panel value="players">
                                            <LobbyUserList users={users} isCurrentUserAdmin={isAdmin} onKickPlayer={onKickPlayer} />
                                        </Tabs.Panel>
                                        <Tabs.Panel value="chat">
                                            <Chat nickname={currentUser?.nickname || 'Anónimo'} />
                                        </Tabs.Panel>
                                    </Tabs>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Floating info button */}
                <div style={{ position: 'fixed', right: '1rem', bottom: '1rem', zIndex: 2100 }}>
                    <ActionIcon
                        variant="filled"
                        size="xl"
                        radius="xl"
                        className={styles.floating_info}
                        aria-label="Ver instrucciones"
                        onClick={() => setShowInstructions(true)}
                    >
                        <IconInfoCircle size={22} />
                    </ActionIcon>
                </div>
            </div>

            {/* Instructions Modal */}
            <Modal
                opened={showInstructions}
                onClose={() => setShowInstructions(false)}
                title="Cómo jugar"
                centered
                fullScreen={false}
                zIndex={10010}
                size={520}
                radius="lg"
                overlayProps={{ opacity: 0.55, blur: 2, zIndex: 10000 }}
                portalProps={{ target: document.body }}
                transitionProps={{ duration: 150 }}
                classNames={{
                    content: styles.instructionsModalContent,
                    inner: styles.instructionsModalInner,
                    header: styles.instructionsModalHeader,
                    title: styles.instructionsModalTitle,
                    body: styles.instructionsModalBody,
                }}
            >
                <Modal.Body>
                    <InstructionsSlideshow slides={defaultInstructionSlides} />
                </Modal.Body>
            </Modal>
        </>
    );
};

export default LobbyScreenDesktop;
