import { WSEvents } from './WSEvents'; 
import { Socket } from "socket.io-client";

export const reconnectRoom = (
    socket: Socket,
    sessionId: string,
    onSuccess: (roomCode: string) => void,
    onError: (msg: string) => void
  ) => {
    socket.emit(WSEvents.RECONNECT, { sessionId });
  
    socket.once(WSEvents.RECONNECTED, (data) => {
      onSuccess(data.roomCode);
    });
  
    socket.once(WSEvents.RECONNECT_ERROR, (error) => {
      onError(error.message || "Reconnect error");
    });
  };
  