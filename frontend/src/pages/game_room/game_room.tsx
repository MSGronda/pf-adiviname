import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import LobbyScreen from "../../components/game_room/lobby_screen/lobby_screen";
import type { LobbyUser } from "../../components/user_lobby_item/user_lobby_item";
import { joinRoom } from "../../web_sockets/joinRoom";
import { useSocket } from "../../web_sockets/socketProvider";
import { WSEvents } from "../../web_sockets/WSEvents";
import styles from "./game_room.module.css";
import { startGame } from "../../web_sockets/startGame";
import GameplayScreen from "../../components/game_room/gameplay_screen/gameplay_screen";
import { reconnectRoom } from "../../web_sockets/reconnectRoom";

// TODO: cambiar esto a que lo reciba del ws
type GameState = "lobby" | "playing" | "results";


const GameRoom: React.FC = () => {
    const socket = useSocket();
    const { code } = useParams();
    const navigate = useNavigate();
    const hasJoined = useRef(false);

    const [gameState, setGameState] = useState<GameState>("lobby");

    const [users, setUsers] = useState<LobbyUser[]>([]);

    useEffect(() => {
        // Set page title
        document.title = "Sala de juego - Adiviname";

        const token = sessionStorage.getItem("JoinToken");
        const sessionId = sessionStorage.getItem("SessionId")

        if (!token || !sessionId) {
            console.log("No join token nor sessionId found, redirecting to join page");
            navigate("/join");
            return;
        }

        const attemptJoin = () => {
            joinRoom(
              socket,
              token,
              (roomCode: string) => {
                console.log(`Successfully joined room: ${roomCode}`);
              },
              (errorMessage) => {
                console.error("Join failed:", errorMessage);
                hasJoined.current = false;
                navigate("/join");
              }
            );
          };
        
          const attemptReconnect = () => {
            reconnectRoom(
              socket,
              sessionId,
              (roomCode) => {
                console.log(`Successfully reconnected to room: ${roomCode}`);
              },
              (errorMessage) => {
                console.warn("Reconnect failed, attempting fresh join:", errorMessage);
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
              socket.once("connect", attemptReconnect);
            }
          }

        // WebSocket listeners
        socket.on(WSEvents.LOBBY_STATE, (data) => {
            console.log("Received full lobby state:", data);

            const { players } = data;
            const mySocketId = socket.id;

            const processed = players.map((p: { nickname: string; isAdmin: boolean; socketId: string }) => ({
                nickname: p.nickname,
                isAdmin: p.isAdmin,
                isPlayer: p.socketId === mySocketId,
                socketId: p.socketId
            }));

            setUsers(processed);
        });

        socket.on(WSEvents.USER_JOINED, (data) => {
            const { nickname, socketId, isAdmin } = data;
            const mySocketId = socket.id;

            const newUser = {
                nickname,
                isAdmin,
                isPlayer: socketId === mySocketId,
                socketId
            };

            console.log("New player joined:", newUser);
            setUsers(prev => [...prev, newUser]);
        });

        socket.on(WSEvents.GAME_STARTED, () => {
            console.log("Game started signal received from server");
            setGameState("playing"); // or "playing" depending on your game flow
        });

        socket.on(WSEvents.USER_LEFT, ({ socketId }) => {
            console.log("Player left, socketId: ", socketId)
            setUsers(prev => prev.filter(user => user.socketId !== socketId));
        })

        return () => {
            socket.off(WSEvents.LOBBY_STATE);
            socket.off(WSEvents.USER_JOINED);
            socket.off(WSEvents.USER_LEFT);
            socket.off(WSEvents.RECONNECTED);
            socket.off(WSEvents.ERROR);
        };
    }, [navigate, socket]);


    const handleStartGame = () => {
        startGame(socket,
            () => {
                console.log("Game successfully started");
            },
            (errMsg) => {
                console.error("Could not start game:", errMsg);
            }
        );
    }

    const renderScreen = () => {
        switch (gameState) {
            case "lobby":
                return <LobbyScreen code={code!} users={users} onStartGame={handleStartGame} />
            case "playing":
                return <GameplayScreen users={users} />
            default:
                return null;

        }
    }

    return (
        <div className={styles.full_screen}>
            <div className={styles.content}>{renderScreen()}</div>
        </div>
    );
};

export default GameRoom;