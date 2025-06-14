import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import LobbyScreen from "../../components/game_room/lobby_screen/lobby_screen";
import type { LobbyUser } from "../../components/user_lobby_item/user_lobby_item";
import { joinRoom } from "../../web_sockets/joinRoom";
import { useSocket } from "../../web_sockets/socketProvider";
import { WSEvents } from "../../web_sockets/WSEvents";
import styles from "./game_room.module.css";

// TODO: cambiar esto a que lo reciba del ws
type GameState = "lobby" | "countdown" | "playing" | "results";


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
        
        console.log("GameRoom mounted");
        const token = sessionStorage.getItem("JoinToken");

        if (!token) {
            console.log("No join token found, redirecting to join page");
            navigate("/join");
            return;
        }

        if (!hasJoined.current) {
            hasJoined.current = true;

            joinRoom(
                socket,
                token,
                (roomCode) => {
                    console.log(`Successfully joined room: ${roomCode}`);
                },
                (errorMessage) => {
                    console.error("Join failed:", errorMessage);
                    hasJoined.current = false;
                    navigate("/join");
                }
            );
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

        socket.on(WSEvents.USER_LEFT, ({socketId}) => {
            console.log("Player left, socketId: ", socketId)
            setUsers(prev => prev.filter(user => user.socketId !== socketId));
        })

        return () => {
            socket.off(WSEvents.LOBBY_STATE);
            socket.off(WSEvents.USER_JOINED);
            socket.off(WSEvents.USER_LEFT);
        };
    }, [navigate, socket]);

    const renderScreen = () => {
        switch (gameState) {
            case "lobby":
                return <LobbyScreen code={code!} users={users} />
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