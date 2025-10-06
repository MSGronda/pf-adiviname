import { useMediaQuery } from '@mantine/hooks';
import { useEffect, useState } from 'react';
import type { DeckDTO } from '../../../services/dtos/deck_dtos';
import { useSocket } from '../../../web_sockets/socketProvider';
import { WSEvents } from '../../../web_sockets/WSEvents';
import type { LobbyUser } from '../../user_lobby_item/user_lobby_item';
import LobbyScreenDesktop from './lobby_screen_desktop';
import LobbyScreenMobile from './lobby_screen_mobile';


interface LobbyProps {
    code: string;
    users: LobbyUser[];
    deck: DeckDTO
    onStartGame: () => void;
    onLeaveGame: () => void;
}


const LobbyScreen: React.FC<LobbyProps> = ({ code, users, deck, onStartGame, onLeaveGame }) => {
    const [reconnectInfo, setReconnectInfo] = useState<{ timeLeft: number; reason: string; visible: boolean }>(
        { timeLeft: 0, reason: '', visible: false }
    );
    const isMobile = useMediaQuery('(max-width: 768px)');
    const socket = useSocket();

    // Handler to kick a player (admin only)
    const onKickPlayer = (socketId: string) => {
        if (!socket) return;
        socket.emit(WSEvents.KICK_PLAYER, { targetSocket: socketId });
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

    if (isMobile) {
        return (
            <LobbyScreenMobile
                code={code}
                users={users}
                deck={deck}
                onStartGame={onStartGame}
                onLeaveGame={onLeaveGame}
                onKickPlayer={onKickPlayer}
                reconnectInfo={reconnectInfo}
            />
        );
    }

    return (
        <LobbyScreenDesktop
            code={code}
            users={users}
            deck={deck}
            onStartGame={onStartGame}
            onLeaveGame={onLeaveGame}
            onKickPlayer={onKickPlayer}
            reconnectInfo={reconnectInfo}
        />
    );
};

export default LobbyScreen;
