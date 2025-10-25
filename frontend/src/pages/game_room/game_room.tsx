import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import LobbyScreen from '../../components/game_room/lobby_screen/lobby_screen';
import type { LobbyUser } from '../../components/user_lobby_item/user_lobby_item';
import { joinRoom } from '../../web_sockets/joinRoom';
import { useSocket } from '../../web_sockets/socketProvider';
import { useGameState } from '../../hooks/useGameState';
import { WSEvents } from '../../web_sockets/WSEvents';
import styles from './game_room.module.css';
import { startGame } from '../../web_sockets/startGame';
import GameplayScreen from '../../components/game_room/gameplay_screen/gameplay_screen';
import { reconnectRoom } from '../../web_sockets/reconnectRoom';
import type { DeckDTO } from '../../services/dtos/deck_dtos';

const GameRoom: React.FC = () => {
    const socket = useSocket();
    const { code } = useParams();
    const navigate = useNavigate();
    const hasJoined = useRef(false);

    // No necesitamos estado local para gameState - usamos el del backend
    // const [gameState, setGameState] = useState<GameState>("lobby");

    const [users, setUsers] = useState<LobbyUser[]>([]);
    const [deck, setDeck] = useState<DeckDTO>({ id: -1, title: '', theme: '', cards: [], hints: [] });
    const [nickname, setNickname] = useState<string>('');

    // Hook para obtener el estado del juego desde el backend (SOLO AQUÍ)
    const {
        gameState: gameHookState,
        isConnected,
        selectHint,
        voteCard,
        getCurrentHint,
        getCurrentHintPair,
        nickname: gameStateNickname,
        setNickname: setGameStateNickname,
    } = useGameState(nickname);

    // Usar roomState del backend en lugar de estado local
    const currentScreen = gameHookState.roomState === 'in_game' ? 'playing' : 'lobby';

    // Determine if current user is admin
    const currentUser = users.find(user => user.isPlayer);
    const isAdmin = currentUser?.isAdmin || false;

    console.log(
        'GameRoom: Current screen based on roomState:',
        currentScreen,
        'roomState:',
        gameHookState.roomState
    );
    console.log('GameRoom: Full gameState:', gameHookState);
    console.log('GameRoom: Current user is admin:', isAdmin);

    useEffect(() => {
        // Set page title
        document.title = 'Sala de juego - Adiviname';

        const token = sessionStorage.getItem('JoinToken');
        const sessionId = sessionStorage.getItem('SessionId');

        if (!token || !sessionId) {
            console.log('No join token nor sessionId found, redirecting to join page');
            navigate('/join');
            return;
        }

        const attemptJoin = () => {
            joinRoom(
                socket,
                token,
                (roomCode: string) => {
                    console.log(`Successfully joined room: ${roomCode}`);
                },
                errorMessage => {
                    console.error('Join failed:', errorMessage);
                    hasJoined.current = false;
                    navigate('/join');
                }
            );
        };

        const attemptReconnect = () => {
            reconnectRoom(
                socket,
                sessionId,
                roomCode => {
                    console.log(`Successfully reconnected to room: ${roomCode}`);
                },
                errorMessage => {
                    console.warn('Reconnect failed, attempting fresh join:', errorMessage);
                    attemptJoin();
                }
            );
        };

        if (!hasJoined.current) {
            hasJoined.current = true;

            if (socket.connected) {
                attemptReconnect();
            } else {
                socket.connect();
                socket.once('connect', attemptReconnect);
            }
        }

        // WebSocket listeners
        socket.on(WSEvents.LOBBY_STATE, data => {
            console.log('Received full lobby state:', data);

            const { players, deck } = data;
            const mySocketId = socket.id;

            const processed = players.map(
                (p: { nickname: string; isAdmin: boolean; socketId: string }) => ({
                    nickname: p.nickname,
                    isAdmin: p.isAdmin,
                    isPlayer: p.socketId === mySocketId,
                    socketId: p.socketId,
                })
            );

            setUsers(processed);
            setDeck(deck);

            // Set current user's nickname
            const currentUser = processed.find(
                (p: { nickname: string; isAdmin: boolean; isPlayer: boolean; socketId: string }) => p.isPlayer
            );
            
            if (currentUser) {
                setNickname(currentUser.nickname);
                setGameStateNickname(currentUser.nickname); // Sync to hook
            }
        });

        socket.on(WSEvents.DECK_CHANGED, data => {
            const { deck } = data;
            setDeck(deck)
        })

        socket.on(WSEvents.USER_JOINED, data => {
            const { nickname, socketId, isAdmin } = data;
            const mySocketId = socket.id;

            const newUser = {
                nickname,
                isAdmin,
                isPlayer: socketId === mySocketId,
                socketId,
            };

            console.log('New player joined:', newUser);
            setUsers(prev => [...prev, newUser]);
        });

        socket.on(WSEvents.USER_LEFT, ({ socketId }) => {
            console.log('Player left, socketId: ', socketId);
            setUsers(prev => prev.filter(user => user.socketId !== socketId));
        });

        // Listen for ROOM_CLOSED event
        socket.on(WSEvents.ROOM_CLOSED, data => {
            alert(data?.message || 'La sala ha sido cerrada por el admin.');
            sessionStorage.removeItem('JoinToken');
            sessionStorage.removeItem('SessionId');
            navigate('/');
        });

        socket.on(WSEvents.PLAYER_KICKED, data => {
            alert(data?.message || 'Has sido expulsado de la sala.');
            sessionStorage.removeItem('JoinToken');
            sessionStorage.removeItem('SessionId');
            navigate('/');
        })

        // Listen for GAME_STATE event to update nickname after reconnect
        socket.on(WSEvents.GAME_STATE, data => {
            if (data.nickname) {
                setNickname(data.nickname);
                setGameStateNickname(data.nickname); // Sync to hook
            }
        });

        return () => {
            socket.off(WSEvents.LOBBY_STATE);
            socket.off(WSEvents.USER_JOINED);
            socket.off(WSEvents.USER_LEFT);
            // socket.off(WSEvents.GAME_STARTED); // Ya no lo escuchamos aquí
            socket.off(WSEvents.RECONNECTED);
            socket.off(WSEvents.GAME_ERROR);
            socket.off(WSEvents.ROOM_CLOSED);
            socket.off(WSEvents.GAME_STATE);
        };
    }, [navigate, socket, setGameStateNickname]);

    const handleStartGame = () => {
        startGame(
            socket,
            () => {
                console.log('Game successfully started');
            },
            errMsg => {
                console.error('Could not start game:', errMsg);
            }
        );
    };

    const handleLeaveGame = () => {
        const confirmText = isAdmin? 
              '¿Estás seguro de que quieres terminar la sala? Esto cerrará la sala para todos los jugadores.'
            : '¿Estás seguro de que quieres abandonar la partida?';
        if (window.confirm(confirmText)) {
            socket.emit(WSEvents.LEAVE_GAME);
            sessionStorage.removeItem('JoinToken');
            sessionStorage.removeItem('SessionId');
            navigate('/');
        }
    };

    const handlePlayAgain = () => {
        console.log('Play again requested - sending START_NEW_GAME event');
        socket.emit(WSEvents.START_NEW_GAME);
    };

    // Add handler for NEW_GAME_STARTED event
    useEffect(() => {
        if (!socket) {
            return;
        }

        const handleNewGameStarted = () => {
            console.log('GameRoom: NEW_GAME_STARTED received - game reset to lobby');
            // The game state will be automatically updated when LOBBY_STATE is received
        };

        socket.on(WSEvents.NEW_GAME_STARTED, handleNewGameStarted);

        return () => {
            socket.off(WSEvents.NEW_GAME_STARTED, handleNewGameStarted);
        };
    }, [socket]);

    const renderScreen = () => {
        switch (currentScreen) {
            case 'lobby':
                return <LobbyScreen code={code!} users={users} deck={deck} onStartGame={handleStartGame} onLeaveGame={handleLeaveGame} />;
            case 'playing':
                return (
                    <GameplayScreen
                        nickname={gameStateNickname}
                        onPlayAgain={handlePlayAgain}
                        gameState={gameHookState}
                        isConnected={isConnected}
                        selectHint={selectHint}
                        voteCard={voteCard}
                        getCurrentHint={getCurrentHint}
                        getCurrentHintPair={getCurrentHintPair}
                        isAdmin={isAdmin}
                    />
                );
            default:
                return null;
        }
    };

    return (
        <div className={styles.full_screen}>
            <div className={styles.content}>{renderScreen()}</div>
        </div>
    );
};

export default GameRoom;
