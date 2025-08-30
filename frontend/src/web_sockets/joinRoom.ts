import { WSEvents } from './WSEvents';
import { Socket } from 'socket.io-client';

export const joinRoom = (
    socket: Socket,
    token: string,
    onSuccess: (roomCode: string) => void,
    onError: (msg: string) => void
) => {
    function emitJoin() {
        socket.emit(WSEvents.JOIN_ROOM, { token });

        // Listen for response
        socket.once(WSEvents.JOINED, data => {
            onSuccess(data.roomCode);
        });

        socket.once(WSEvents.JOIN_ROOM_ERROR, error => {
            onError(error.message || 'Unknown error');
        });
    }
    if (socket.connected) {
        console.log('Socket already connected, joining directly');
        emitJoin();
    } else {
        console.log('Connecting socket...');
        socket.connect();
        socket.once('connect', emitJoin);
    }
};
