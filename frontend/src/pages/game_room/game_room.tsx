import { useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { joinRoom } from "../../web_sockets/joinRoom";
import { useSocket } from "../../web_sockets/socketProvider";

const GameRoom: React.FC = () => {
    const socket = useSocket();
    const { code } = useParams();
    const navigate = useNavigate();
    const hasJoined = useRef(false);

    useEffect(() => {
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

        // Only disconnect socket if the entire app is closing (optional)
        return () => {
            console.log("GameRoom unmounted");
            // Optional: don't disconnect here unless you have to
            // socket.disconnect();
        };
    }, [navigate, socket]);

    return (
        <div>
            <h1>Game Room: {code}</h1>
            {/* Game UI here */}
        </div>
    );
};

export default GameRoom;