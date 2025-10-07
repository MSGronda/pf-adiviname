import { ActionIcon, Button, Modal, Tabs, Text, Tooltip } from '@mantine/core';
import { IconArrowsExchange, IconCheck, IconCopy, IconInfoCircle, IconX } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import type { DeckDTO } from '../../../services/dtos/deck_dtos';
import { useSocket } from '../../../web_sockets/socketProvider';
import { WSEvents } from '../../../web_sockets/WSEvents';
import ChangeDeckModal from '../../change_deck/change_deck';
import { DeckCard } from '../../deck_card/deck_card';
import LobbyUserList from '../../user_lobby_item/lobby_user_list';
import type { LobbyUser } from '../../user_lobby_item/user_lobby_item';
import Chat from '../chat/chat';
import InstructionsSlideshow from '../instructions_slideshow/instructions_slideshow';
import { defaultInstructionSlides } from '../instructions_slideshow/slides';
import styles from './lobby_screen_mobile.module.css';

interface LobbyMobileProps {
    code: string;
    users: LobbyUser[];
    deck: DeckDTO;
    onStartGame: () => void;
    onLeaveGame: () => void;
    onKickPlayer: (socketId: string) => void;
    reconnectInfo: { timeLeft: number; reason: string; visible: boolean };
}

const LobbyScreenMobile: React.FC<LobbyMobileProps> = ({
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

                <div className={styles.main_section}>
                    <div className={styles.info}>
                        <div className={styles.tabs_container}>
                            <Tabs
                                defaultValue="players"
                                keepMounted={false}
                                classNames={{ panel: styles.tabs_panel }}
                            >
                                <Tabs.List grow>
                                    <Tabs.Tab value="players">
                                        Jugadores ({users.length})
                                    </Tabs.Tab>
                                    <Tabs.Tab value="chat">Chat</Tabs.Tab>
                                </Tabs.List>
                                <Tabs.Panel value="players">
                                    <div className={styles.panel_body}>
                                        <LobbyUserList users={users} isCurrentUserAdmin={isAdmin} onKickPlayer={onKickPlayer} />
                                    </div>
                                </Tabs.Panel>
                                <Tabs.Panel value="chat">
                                    <div className={styles.panel_body}>
                                        <Chat nickname={currentUser?.nickname || 'Anónimo'} />
                                    </div>
                                </Tabs.Panel>
                            </Tabs>
                        </div>
                    </div>
                </div>

                {/* Mobile actions bar */}
                <div className={styles.mobile_actions_bar}>
                    <div className={styles.mobile_actions_left}>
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
                    <ActionIcon
                        variant="filled"
                        size="lg"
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
                size="90%"
                yOffset={0}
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

export default LobbyScreenMobile;
