import {
    Alert,
    Box,
    Button,
    Drawer,
    Flex,
    Group,
    Notification,
    Paper,
    Stack,
    Text,
} from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { IconAlertTriangle, IconInfoCircle, IconMessage, IconMessageCircle, IconUsers, IconX } from '@tabler/icons-react';
import React, { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { GameState } from '../../../hooks/useGameState';
import { UserService } from '../../../services/user_service';
import { GamePhases } from '../../../types';
import { useSocket } from '../../../web_sockets/socketProvider';
import { WSEvents } from '../../../web_sockets/WSEvents';
import Chat from '../chat/chat';
import styles from './gameplay_screen.module.css';
import DiscussionPhase from './phases/discussion_phase';
import GameEndPhase from './phases/game_end_phase';
import HintSelectionPhase from './phases/hint_selection_phase';
import RoundResultsPhase from './phases/round_results_phase';
import TransitionPhase from './phases/transition_phase';
import VotingPhase from './phases/voting_phase';
import WaitingForHintPhase from './phases/waiting_for_hint_phase';
import Timer from './timer/timer';

interface gameplayProps {
    nickname: string;
    onPlayAgain: () => void;
    gameState: GameState;
    isConnected: boolean;
    selectHint: (hint: string) => void;
    voteCard: (cardId: string, selected: boolean) => void;
    getCurrentHint: () => string | null;
    getCurrentHintPair: () => { hint1: string; hint2: string } | null;
    isAdmin: boolean;
}

interface Player {
    nickname: string;
    isAdmin: boolean;
    socketId: string;
}

const GameplayScreen: React.FC<gameplayProps> = ({
    nickname,
    onPlayAgain,
    gameState,
    selectHint,
    voteCard,
    getCurrentHint,
    getCurrentHintPair,
    isAdmin,
}) => {
    console.log(
        'GameplayScreen: Rendering - phase:',
        gameState.phase,
        'timeLeft:',
        gameState.timeLeft
    );

    console.log(`NICKNAME: ${nickname}`);
    const socket = useSocket();
    const navigate = useNavigate();
    const isMobile = useMediaQuery('(max-width: 768px)');
    const [showPlayersModal, setShowPlayersModal] = useState(false);
    const [players, setPlayers] = useState<Player[]>([]);
    const [isLoadingPlayers, setIsLoadingPlayers] = useState(false);
    const [isLeavingGame, setIsLeavingGame] = useState(false);
    const [notifications, setNotifications] = useState<
        Array<{ id: string; message: string; type: 'info' | 'warning' }>
    >([]);
    const [reconnectInfo, setReconnectInfo] = useState<{
        timeLeft: number;
        reason: string;
        visible: boolean;
    }>({ timeLeft: 0, reason: '', visible: false });
    const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
    const [mobileActiveTab, setMobileActiveTab] = useState('hints');
    const [unreadMessageCount, setUnreadMessageCount] = useState(0);
    const [showChatNotification, setShowChatNotification] = useState(false);
    const [lastMessagePreview, setLastMessagePreview] = useState<string>('');

    const handleMobileTabChange = (tab: string | null) => {
        if (tab) setMobileActiveTab(tab);
    };

    const handleMobilePanelOpen = () => {
        setMobilePanelOpen(true);
        // Clear unread count when chat is opened
        setUnreadMessageCount(0);
    };

    const showBriefChatNotification = useCallback((messagePreview: string) => {
        setLastMessagePreview(messagePreview);
        setShowChatNotification(true);
        // Hide notification after 3 seconds
        setTimeout(() => {
            setShowChatNotification(false);
        }, 3000);
    }, []);

    console.log(
        'GameplayScreen: Modal state - showPlayersModal:',
        showPlayersModal,
        'players:',
        players.length
    );

    const addNotification = useCallback((message: string, type: 'info' | 'warning' = 'info') => {
        const id = Date.now().toString();
        setNotifications(prev => [...prev, { id, message, type }]);

        // Auto-remove notification after 5 seconds
        setTimeout(() => {
            setNotifications(prev => prev.filter(n => n.id !== id));
        }, 5000);
    }, []);

    const removeNotification = (id: string) => {
        setNotifications(prev => prev.filter(n => n.id !== id));
    };

    const handleViewPlayers = () => {
        console.log('GameplayScreen: Requesting players list...');
        console.log('GameplayScreen: Socket connected:', socket?.connected);
        console.log('GameplayScreen: Socket ID:', socket?.id);
        setIsLoadingPlayers(true);
        socket?.emit(WSEvents.GET_PLAYERS);

        // Add timeout to prevent infinite loading
        setTimeout(() => {
            if (isLoadingPlayers) {
                console.log('GameplayScreen: Players request timeout, stopping loading');
                setIsLoadingPlayers(false);
            }
        }, 5000);
    };

    const handleLeaveGame = () => {
        console.log('GameplayScreen: Attempting to leave game...');
        console.log('GameplayScreen: Socket connected:', socket?.connected);
        console.log('GameplayScreen: Socket ID:', socket?.id);

        if (confirm('¿Estás seguro de que quieres abandonar la partida?')) {
            console.log('GameplayScreen: User confirmed leaving game');
            setIsLeavingGame(true);
            socket?.emit(WSEvents.LEAVE_GAME);

            // Fallback: if no response in 3 seconds, redirect anyway
            setTimeout(() => {
                if (isLeavingGame) {
                    console.log('GameplayScreen: Fallback redirect after 3 seconds');
                    setIsLeavingGame(false);
                    redirectAfterLeave();
                }
            }, 3000);
        }
    };

    const redirectAfterLeave = useCallback(() => {
        // Clear session storage
        sessionStorage.removeItem('JoinToken');
        sessionStorage.removeItem('SessionId');

        // Redirect based on authentication status
        if (UserService.isAuthenticated()) {
            console.log('GameplayScreen: User is authenticated, redirecting to /home');
            navigate('/home');
        } else {
            console.log('GameplayScreen: User is not authenticated, redirecting to /');
            navigate('/');
        }
    }, [navigate]);

    // Listen for players list response
    React.useEffect(() => {
        if (!socket) {
            return;
        }

        const handlePlayersList = (data: { players: Player[] }) => {
            console.log('GameplayScreen: Received players list:', data);
            console.log('GameplayScreen: Players count:', data.players?.length);
            console.log('GameplayScreen: Setting showPlayersModal to true');
            setPlayers(data.players);
            setShowPlayersModal(true);
            setIsLoadingPlayers(false);
        };

        const handlePlayerLeftGame = (data: {
            nickname: string;
            message: string;
            socketId: string;
            isLeavingPlayer?: boolean;
        }) => {
            console.log('GameplayScreen: Player left game:', data);
            console.log('GameplayScreen: Current socket ID:', socket?.id);
            console.log('GameplayScreen: isLeavingPlayer flag:', data.isLeavingPlayer);
            console.log('GameplayScreen: Socket ID match:', data.socketId === socket?.id);

            // Check if the current player is the one leaving
            if (data.isLeavingPlayer || data.socketId === socket?.id) {
                console.log('GameplayScreen: Current player left the game, redirecting');
                setIsLeavingGame(false); // Reset the state
                redirectAfterLeave();
                return;
            }

            // This is another player leaving - show notification
            console.log('GameplayScreen: Another player left the game:', data.nickname);
            addNotification(`${data.nickname} abandonó la partida`, 'warning');
        };

        const handlePlayerJoined = (data: {
            nickname: string;
            socketId: string;
            isAdmin: false;
        }) => {
            // this is a player reconnection, show notification
            addNotification(`${data.nickname} se unió a la partida`, 'info');
        };

        const handleError = (data: { message: string }) => {
            console.log('GameplayScreen: WebSocket error:', data);
            setIsLoadingPlayers(false);
        };

        const handleDisconnect = () => {
            console.log('GameplayScreen: Socket disconnected');
            console.log('GameplayScreen: isLeavingGame state:', isLeavingGame);

            // If the user was trying to leave the game, redirect to lobby
            // This is a fallback in case the PLAYER_LEFT_GAME event doesn't arrive
            if (isLeavingGame) {
                console.log('GameplayScreen: User was leaving game, redirecting after disconnect');
                setTimeout(() => {
                    console.log('GameplayScreen: Executing fallback redirect');
                    setIsLeavingGame(false);
                    redirectAfterLeave();
                }, 500);
            } else {
                console.log('GameplayScreen: Unexpected disconnect, not redirecting');
            }
        };

        socket.on(WSEvents.PLAYERS_LIST, handlePlayersList);
        socket.on(WSEvents.USER_JOINED, handlePlayerJoined);
        socket.on(WSEvents.PLAYER_LEFT_GAME, handlePlayerLeftGame);
        socket.on(WSEvents.GAME_ERROR, handleError);
        socket.on('disconnect', handleDisconnect);

        return () => {
            socket.off(WSEvents.PLAYERS_LIST, handlePlayersList);
            socket.off(WSEvents.USER_JOINED, handlePlayerJoined);
            socket.off(WSEvents.PLAYER_LEFT_GAME, handlePlayerLeftGame);
            socket.off(WSEvents.GAME_ERROR, handleError);
            socket.off('disconnect', handleDisconnect);
        };
    }, [socket, isLeavingGame, addNotification, redirectAfterLeave]);

    // --- SOCKET EVENTS FOR RECONNECT ---
    React.useEffect(() => {
        if (!socket) {
            return;
        }

        const handleAttemptingReconnect = (data: { timeLeft: number; reason: string }) => {
            setReconnectInfo({
                timeLeft: data.timeLeft,
                reason: data.reason,
                visible: true,
            });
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

    // --- CHAT MESSAGE NOTIFICATIONS FOR MOBILE ---
    React.useEffect(() => {
        if (!socket || !isMobile) {
            return;
        }

        const handleChatMessage = (msg: { nickname: string; text: string; timestamp: number; senderSocketId?: string }) => {
            // Don't count messages from the current user
            if (msg.senderSocketId === socket.id || msg.nickname === nickname) {
                return;
            }

            // Only count if drawer is closed
            if (!mobilePanelOpen) {
                setUnreadMessageCount(prev => prev + 1);
                const messagePreview = `${msg.nickname}: ${msg.text.length > 60 ? msg.text.substring(0, 60) + '...' : msg.text}`;
                showBriefChatNotification(messagePreview);
            }
        };

        socket.on(WSEvents.CHAT_MESSAGE_BROADCAST, handleChatMessage);

        return () => {
            socket.off(WSEvents.CHAT_MESSAGE_BROADCAST, handleChatMessage);
        };
    }, [socket, isMobile, mobilePanelOpen, nickname, showBriefChatNotification]);

    const renderPhaseContent = () => {
        switch (gameState.phase) {
            case GamePhases.WaitingForHint:
                if (gameState.isGameMaster) {
                    return (
                        <HintSelectionPhase
                            hints={gameState.deck?.hints || []}
                            onSelectHint={selectHint}
                            secretCardName={gameState.secretCardName}
                            deck={gameState.deck}
                            round={gameState.round}
                        />
                    );
                } else {
                    return (
                        <WaitingForHintPhase
                            gameMasterNickname={gameState.gameMaster?.nickname || ''}
                            round={gameState.round}
                            selectedHints={gameState.selectedHints}
                        />
                    );
                }

            case GamePhases.HintSelected:
                return (
                    <TransitionPhase
                        message="¡Pista seleccionada!"
                        subMessage="Preparando fase de discusión..."
                    />
                );

            case GamePhases.DiscussionTime: {
                const discussionHint = getCurrentHint();
                const discussionHintPair = getCurrentHintPair();
                console.log(
                    'DiscussionPhase: currentHint:',
                    discussionHint,
                    'currentHintPair:',
                    discussionHintPair
                );
                return (
                    <DiscussionPhase
                        currentHint={discussionHint || ''}
                        currentHintPair={discussionHintPair}
                        round={gameState.round}
                        cards={gameState.deck?.cards || []}
                        selectedHints={gameState.selectedHints}
                        deckHints={gameState.deck?.hints || []}
                        mobileActiveTab={mobileActiveTab}
                        onMobileTabChange={handleMobileTabChange}
                    />
                );
            }

            case GamePhases.VotingTime: {
                const votingHint = getCurrentHint();
                const votingHintPair = getCurrentHintPair();
                console.log(
                    'VotingPhase: currentHint:',
                    votingHint,
                    'currentHintPair:',
                    votingHintPair
                );
                return (
                    <VotingPhase
                        cards={gameState.deck?.cards || []}
                        currentHint={votingHint || ''}
                        currentHintPair={votingHintPair}
                        round={gameState.round}
                        onVoteCard={voteCard}
                        yourVotes={gameState.yourVotes}
                        votes={gameState.votes}
                        isGameMaster={gameState.isGameMaster}
                        selectedHints={gameState.selectedHints}
                        deckHints={gameState.deck?.hints || []}
                        mobileActiveTab={mobileActiveTab}
                        onMobileTabChange={handleMobileTabChange}
                    />
                );
            }

            case GamePhases.RoundResults:
                return (
                    <RoundResultsPhase
                        discardedCards={gameState.discardedCards}
                        totalVotes={gameState.totalVotes}
                        quorum={gameState.quorum}
                        deck={gameState.deck}
                        round={gameState.round}
                        onNextRound={() => { }}
                    />
                );

            case GamePhases.GameEnded:
                return (
                    <GameEndPhase
                        result={gameState.gameResult || 'loss'}
                        secretCardId={gameState.secretCardId || ''}
                        deck={gameState.deck}
                        discardedCards={gameState.discardedCards}
                        onPlayAgain={onPlayAgain}
                        isAdmin={isAdmin}
                    />
                );

            default:
                return (
                    <Stack gap="md" align="center" justify="center" h="100%">
                        <Text size="xl" fw={700}>
                            Cargando juego...
                        </Text>
                    </Stack>
                );
        }
    };

    console.log('GameplayScreen: About to render modal with showPlayersModal:', showPlayersModal);
    return (
        <Box p="md" style={{ minHeight: '100vh', height: '100vh', overflow: 'hidden' }}>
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
                    <Group justify="center" gap="sm">
                        <IconAlertTriangle color="#f59f00" />
                        <Text fw={600} c="orange">
                            {reconnectInfo.reason} &mdash; Esperando reconexión... (
                            {reconnectInfo.timeLeft}s)
                        </Text>
                    </Group>
                </div>
            )}

            {/* Notifications */}
            <div
                style={{
                    position: 'fixed',
                    top: '20px',
                    right: '20px',
                    zIndex: 1000,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                }}
            >
                {notifications.map(notification => (
                    <Notification
                        key={notification.id}
                        title={
                            notification.type === 'warning' ? 'Jugador desconectado' : 'Información'
                        }
                        color={notification.type === 'warning' ? 'orange' : 'blue'}
                        icon={
                            notification.type === 'warning' ? (
                                <IconX size="1rem" />
                            ) : (
                                <IconInfoCircle size="1rem" />
                            )
                        }
                        onClose={() => removeNotification(notification.id)}
                        style={{ minWidth: '300px' }}
                    >
                        {notification.message}
                    </Notification>
                ))}
            </div>

            {/* Mobile Chat Notification */}
            {isMobile && showChatNotification && (
                <div
                    style={{
                        position: 'fixed',
                        bottom: '20px',
                        left: '20px',
                        right: '20px',
                        zIndex: 1000,
                        background: 'rgba(37, 38, 43, 0.95)',
                        color: 'white',
                        padding: '12px 16px',
                        borderRadius: '12px',
                        fontSize: '14px',
                        backdropFilter: 'blur(10px)',
                        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        animation: 'slideUp 0.3s ease-out',
                    }}
                >
                    <IconMessageCircle size="1rem" />
                    <Text
                        size="sm"
                        style={{
                            flex: 1,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {lastMessagePreview}
                    </Text>
                </div>
            )}

            {isMobile ? (
                <>
                    {/* Mobile top strip with chat button */}
                    <div className={styles.mobile_top_strip}>
                        <Button
                            variant="filled"
                            size="compact-md"
                            className={styles.hamburger_button}
                            onClick={handleMobilePanelOpen}
                            style={{ position: 'relative' }}
                        >
                            <IconMessage size="1.2rem" />
                            {unreadMessageCount > 0 && (
                                <div
                                    style={{
                                        position: 'absolute',
                                        top: '2px',
                                        right: '2px',
                                        background: '#ff6b6b',
                                        color: 'white',
                                        borderRadius: '50%',
                                        width: '18px',
                                        height: '18px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '10px',
                                        fontWeight: 'bold',
                                        minWidth: '18px',
                                        border: '2px solid white',
                                        boxSizing: 'border-box',
                                    }}
                                >
                                    {unreadMessageCount > 99 ? '99+' : unreadMessageCount}
                                </div>
                            )}
                        </Button>
                    </div>

                    {/* Spacer to prevent content underlap with fixed top strip */}
                    <div className={styles.mobile_content_spacer} />

                    {/* Top: Round info (moved from panel) */}
                    <div className={styles.top_bar}>
                        {5 - gameState.round !== 0 &&
                            <Paper shadow="sm" p="md" radius="md" withBorder bg="#ffece8">
                                <Stack gap={10}>
                                    <Text fw={700} size="lg">
                                        Ronda {gameState.round} de 5
                                    </Text>
                                    <Text size="sm" c="dimmed">
                                        {5 - gameState.round} ronda
                                        {5 - gameState.round !== 1 ? 's' : ''} restante
                                        {5 - gameState.round !== 1 ? 's' : ''}
                                    </Text>
                                </Stack>
                            </Paper>
                        }


                        {/* TIMER below round info */}
                        {gameState.timeLeft > 0 && (
                            <Box mt="sm">
                                <Timer seconds={gameState.timeLeft} phase={gameState.phase} />
                            </Box>
                        )}
                    </div>

                    {/* Main content centered and stacked */}
                    <div className={styles.main_mobile_content}>{renderPhaseContent()}</div>

                    {/* Removed floating hamburger; now in the sticky top strip */}

                    {/* Collapsible overlay panel */}
                    <Drawer
                        opened={mobilePanelOpen}
                        onClose={() => setMobilePanelOpen(false)}
                        position="left"
                        size="85%"
                        overlayProps={{ opacity: 0.55, blur: 2 }}
                        zIndex={1500}
                        title={
                            <Text fw={700} className={styles.drawer_title}>
                                Chat
                            </Text>
                        }
                        classNames={{
                            content: styles.drawer_content,
                            header: styles.drawer_header,
                        }}
                    >
                        <Box style={{ display: 'flex', flexDirection: 'column', height: '90dvh', overflow: 'hidden' }}>
                            <Box style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
                                <Chat nickname={nickname} />
                            </Box>
                            <Stack mt="md" style={{ flexShrink: 0 }}>
                                <Button
                                    variant="outline"
                                    color="blue"
                                    fullWidth
                                    leftSection={<IconUsers size="1rem" />}
                                    onClick={handleViewPlayers}
                                    loading={isLoadingPlayers}
                                >
                                    Ver integrantes
                                </Button>
                                <Button
                                    variant="filled"
                                    color="red"
                                    fullWidth
                                    onClick={handleLeaveGame}
                                    leftSection={<IconX size="1rem" />}
                                >
                                    Abandonar partida
                                </Button>
                            </Stack>
                        </Box>
                    </Drawer>
                </>
            ) : (
                <Flex gap="md" style={{ height: '100%', overflow: 'hidden' }}>
                    {/* LEFT COLUMN */}
                    <Flex w={350} direction="column" p="md" bg="#ffece8" style={{ height: '100%', overflow: 'hidden' }}>
                        {/* Top section */}
                        <Stack gap="md">
                            {/* ROUND COUNTER - Show when not in final round */}
                            {5 - gameState.round !== 0 && (
                                <Paper shadow="sm" p="md" radius="md" withBorder bg="#ffece8">
                                    <Stack gap={10}>
                                        <Text fw={700} size="lg">
                                            Ronda {gameState.round} de 5
                                        </Text>
                                        <Text size="sm" c="dimmed">
                                            {5 - gameState.round} ronda
                                            {5 - gameState.round !== 1 ? 's' : ''} restante
                                            {5 - gameState.round !== 1 ? 's' : ''}
                                        </Text>
                                    </Stack>
                                </Paper>
                            )}

                            {/* TIMER - Show when backend sends timer */}
                            {gameState.timeLeft > 0 && (
                                <Timer seconds={gameState.timeLeft} phase={gameState.phase} />
                            )}
                        </Stack>

                        <Box style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
                            <Chat nickname={nickname} />
                        </Box>

                        {/* Bottom section */}
                        <Stack>
                            <Button
                                variant="outline"
                                color="blue"
                                fullWidth
                                leftSection={<IconUsers size="1rem" />}
                                onClick={handleViewPlayers}
                                loading={isLoadingPlayers}
                            >
                                Ver integrantes
                            </Button>
                            <Button
                                variant="filled"
                                color="red"
                                fullWidth
                                onClick={handleLeaveGame}
                                leftSection={<IconX size="1rem" />}
                            >
                                Abandonar partida
                            </Button>
                        </Stack>
                    </Flex>

                    {/* RIGHT COLUMN */}
                    <Stack p="md" gap="md" style={{ flexGrow: 1, minHeight: 0, overflow: 'auto' }}>
                        {/* SELECTED HINTS - Moved from sidebar to main area */}

                        {renderPhaseContent()}
                    </Stack>
                </Flex>
            )}

            {/* Players Modal */}
            {showPlayersModal && (
                <div
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: 'rgba(0, 0, 0, 0.5)',
                        zIndex: 9999,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <Paper
                        p="md"
                        radius="md"
                        withBorder
                        style={{
                            maxWidth: '500px',
                            width: '90%',
                            maxHeight: '80vh',
                            overflow: 'auto',
                            backgroundColor: 'white',
                            zIndex: 10000,
                        }}
                    >
                        <Stack gap="md">
                            <Group justify="space-between" align="center">
                                <Text fw={700} size="lg">
                                    Integrantes de la partida
                                </Text>
                                <Button
                                    variant="subtle"
                                    size="sm"
                                    onClick={() => setShowPlayersModal(false)}
                                >
                                    <IconX size="1rem" />
                                </Button>
                            </Group>

                            <Alert color="blue" icon={<IconUsers size="1rem" />}>
                                <Text size="sm">
                                    {players.length} jugador{players.length !== 1 ? 'es' : ''} en la
                                    partida
                                </Text>
                            </Alert>

                            <Stack gap="xs">
                                {players.map(player => (
                                    <Paper
                                        key={`${player.socketId}-${player.nickname}`}
                                        p="sm"
                                        withBorder
                                    >
                                        <Group justify="space-between">
                                            <Text size="sm" fw={500}>
                                                {player.nickname}
                                                {player.nickname === nickname && (
                                                    <Text
                                                        component="span"
                                                        size="sm"
                                                        c="blue"
                                                        fw={500}
                                                        ml="xs"
                                                    >
                                                        (TÚ)
                                                    </Text>
                                                )}
                                            </Text>
                                            <Group gap="xs">
                                                {player.isAdmin && (
                                                    <Text size="xs" c="blue" fw={500}>
                                                        Admin
                                                    </Text>
                                                )}
                                                {gameState.gameMaster?.nickname ===
                                                    player.nickname && (
                                                        <Text size="xs" c="green" fw={500}>
                                                            Game Master
                                                        </Text>
                                                    )}
                                            </Group>
                                        </Group>
                                    </Paper>
                                ))}
                            </Stack>
                        </Stack>
                    </Paper>
                </div>
            )}
        </Box>
    );
};

export default GameplayScreen;
