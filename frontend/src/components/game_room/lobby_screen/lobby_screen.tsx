import { ActionIcon, Button, Card, Modal, Tabs, Text, Tooltip } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { IconCopy, IconInfoCircle } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import SimpleHeader from '../../simple_header/simple_header';
import LobbyUserList from '../../user_lobby_item/lobby_user_list';
import { type LobbyUser } from '../../user_lobby_item/user_lobby_item';
import Chat from '../chat/chat';
import { useSocket } from '../../../web_sockets/socketProvider';
import { WSEvents } from '../../../web_sockets/WSEvents';
import styles from './lobby_screen.module.css';
import { DeckCard } from '../../deck_card/deck_card';
import type { DeckDTO } from '../../../services/dtos/deck_dtos';
import { DeckService } from '../../../services/deck_service';
import ChangeDeckModal from '../../change_deck/change_deck';


interface LobbyProps {
    code: string;
    users: LobbyUser[];
    deck: DeckDTO
    onStartGame: () => void;
    onLeaveGame: () => void;
}


const LobbyScreen: React.FC<LobbyProps> = ({ code, users, deck, onStartGame, onLeaveGame }) => {
    const currentUser = users.find(user => user.isPlayer);
    const isAdmin = currentUser?.isAdmin;
    const [showCopiedTooltip, setShowCopiedTooltip] = useState(false);
    const [showInstructions, setShowInstructions] = useState(false);
    const [reconnectInfo, setReconnectInfo] = useState<{ timeLeft: number; reason: string; visible: boolean }>(
        { timeLeft: 0, reason: '', visible: false }
    );
    const isMobile = useMediaQuery('(max-width: 768px)');
    const isWideDesktop = useMediaQuery('(min-width: 1350px)');
    const socket = useSocket();

    const [availableDecks, setAvailableDecks] = useState<DeckDTO[]>([]);
    const [isLoadingDecks, setIsLoadingDecks] = useState<boolean>(false);
    const [changeDeckModalOpen, setChangeDeckModalOpen] = useState(false);

    // Handler to kick a player (admin only)
    const onKickPlayer = (socketId: string) => {
        if (!socket) return;
        socket.emit(WSEvents.KICK_PLAYER, { targetSocket: socketId });
    };

    const copyToClipboard = async () => {
        try {
            await navigator.clipboard.writeText(code);
            setShowCopiedTooltip(true);
            setTimeout(() => setShowCopiedTooltip(false), 2000);
        } catch (err) {
            console.error('Failed to copy code to clipboard:', err);
        }
    };

    const fetchDecksForChange = async () => {
        setIsLoadingDecks(true);
        try {
            const data = await DeckService.getAllDecks(); // fetchWithAuth, requires token
            console.log(data);
            setAvailableDecks(data.decks);
            setChangeDeckModalOpen(true);
        } catch (error: any) {
            console.error("Failed to fetch decks", error);
        } finally {
            setIsLoadingDecks(false);
        }
    };

    const handleDeckSelected = (deck: DeckDTO) => {
        socket.emit(WSEvents.CHANGE_DECK, { deckId: deck.id });
    };

    useEffect(() => {
        if (!socket) return;
        const handleAttemptingReconnect = (data: { timeLeft: number; reason: string }) => {
            setReconnectInfo({ timeLeft: data.timeLeft, reason: data.reason, visible: true });
        };
        const handleReconnectSuccess = () => {
            setReconnectInfo(info => ({ ...info, visible: false }));
        };
        socket.on(WSEvents.ATTEMPTING_RECONNECT, handleAttemptingReconnect);
        socket.on(WSEvents.RECONNECT_SUCCESS, handleReconnectSuccess);
        return () => {
            socket.off(WSEvents.ATTEMPTING_RECONNECT, handleAttemptingReconnect);
            socket.off(WSEvents.RECONNECT_SUCCESS, handleReconnectSuccess);
        };
    }, [socket]);

    return (
        <>
            {/* --- RECONNECT NOTIFICATION BANNER --- */}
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
                opened={changeDeckModalOpen}
                onClose={() => setChangeDeckModalOpen(false)}
                decks={availableDecks}
                onDeckSelected={handleDeckSelected}
            />
            {!isMobile && <SimpleHeader />}
            <div className={styles.content}>
                <div className={styles.texts}>
                    <Text fw={700} className={styles.lobby_text}>
                        Sala de Espera
                    </Text>
                    <div className={styles.code_container}>
                        <Text fw={700} c="gray" className={styles.code_text}>
                            Código: {code}
                        </Text>
                        <Tooltip
                            label={showCopiedTooltip ? '¡Copiado!' : 'Copiar código'}
                            withArrow
                        >
                            <Button
                                variant="subtle"
                                size="md"
                                onClick={copyToClipboard}
                                className={styles.copy_button}
                            >
                                <IconCopy size={20} />
                            </Button>
                        </Tooltip>
                    </div>
                    <Text fw={500} c="gray" size="md" className={styles.share_text}>
                        ¡Compartí este código con tus amigos para que se unan!
                    </Text>
                    <br />
                    <Text fw={500} c="gray" size="md">
                        Mazo selecionado:
                    </Text>
                    <div className={styles.row}>
                        <DeckCard
                            id={deck.id}
                            title={deck.title}
                            theme={deck.theme}
                            cards={deck.cards}
                            hints={deck.hints}
                        />
                        {isAdmin &&
                            <Button
                                onClick={() => fetchDecksForChange()}
                                className={styles.start_button}
                            >
                                Cambiar de mazo
                            </Button>
                        }
                    </div>

                </div>
                <div className={styles.main_section}>
                    <div className={styles.info}>
                        {isMobile ? (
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
                        ) : isWideDesktop ? (
                            <>
                                <Chat nickname={currentUser?.nickname || 'Anónimo'} />
                                <LobbyUserList users={users} isCurrentUserAdmin={isAdmin} onKickPlayer={onKickPlayer} />
                                <Card className={styles.instructions} radius="lg">
                                    <h4>Instrucciones</h4>
                                    <span>En el tablero vas a ver una grilla con 16 cartas.</span>
                                    <span>Un jugador va a ser elegido como maestro de juego.</span>
                                    <span>Al maestro se le va a revelar una carta objetivo secreta.</span>
                                    <span>
                                        En cada ronda, el maestro va a elegir una de dos pistas.
                                    </span>
                                    <span>Los demás jugadores tienen que eliminar las cartas incorrectas, tienen tiempo para discutir y votar.</span>
                                    <span>Ganan si al terminar las 5 rondas solo queda la carta correcta.</span>
                                </Card>
                            </>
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
                                <Card className={styles.instructions} radius="lg">
                                    <h4>Instrucciones</h4>
                                    <span>En el tablero vas a ver una grilla con 16 cartas.</span>
                                    <span>Un jugador va a ser elegido como maestro de juego.</span>
                                    <span>Al maestro se le va a revelar una carta objetivo secreta.</span>
                                    <span>
                                        En cada ronda, el maestro va a elegir una de dos pistas.
                                    </span>
                                    <span>Los demás jugadores tienen que eliminar las cartas incorrectas, tienen tiempo para discutir y votar.</span>
                                    <span>Ganan si al terminar las 5 rondas solo queda la carta correcta.</span>
                                </Card>
                            </div>
                        )}
                    </div>
                    {isAdmin && (
                        <div className={styles.start_div}>
                            <Button
                                onClick={onStartGame}
                                className={styles.start_button}
                                disabled={users.length < 2}
                            >
                                Iniciar Juego
                            </Button>
                        </div>
                    )}
                    {/* Leave/End game button for all users */}
                    <div className={styles.leave_div}>
                        <Button
                            onClick={onLeaveGame}
                            className={styles.leave_button}
                            color="red"
                            variant="outline"
                        >
                            {isAdmin ? 'Terminar sala' : 'Abandonar sala'}
                        </Button>
                    </div>
                </div>
                {isMobile && (
                    <div className={styles.mobile_info_bar}>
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
                )}
            </div>

            {/* Instructions Modal */}
            <Modal
                opened={showInstructions}
                onClose={() => setShowInstructions(false)}
                title="Cómo jugar"
                centered
                fullScreen={false}
                zIndex={10010}
                size={isMobile ? '90%' : 520}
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
                    <div className={styles.instructions_modal}>
                        <h4>Instrucciones</h4>
                        <span>En el tablero vas a ver una grilla con 16 cartas.</span>
                        <span>Un jugador va a ser elegido como maestro de juego.</span>
                        <span>Al maestro se le va a revelar una carta objetivo secreta.</span>
                        <span>
                            En cada ronda, el maestro va a elegir una de dos pistas.
                        </span>
                        <span>Los demás jugadores tienen que eliminar las cartas incorrectas, tienen tiempo para discutir y votar.</span>
                        <span>Ganan si al terminar las 5 rondas solo queda la carta correcta.</span>
                    </div>
                </Modal.Body>
            </Modal>
        </>
    );
};

export default LobbyScreen;
