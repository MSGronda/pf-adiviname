import { WSEvents } from './WSEvents';
import { Socket } from 'socket.io-client';

export const startGame = (
    socket: Socket,
    onSuccess?: () => void,
    onError?: (msg: string) => void
) => {
    socket.emit(WSEvents.START_GAME);

    if (onSuccess) {
        socket.once(WSEvents.GAME_STARTED, () => {
            onSuccess();
        });
    }

    if (onError) {
        socket.once(WSEvents.GAME_ERROR, error => {
            onError(error.message || 'Unknown error starting game');
        });
    }
};
