import { io, Socket } from 'socket.io-client';
import Environment from '../environment/environment';

const WS_URL = Environment.backend_url;

export const socket: Socket = io(WS_URL, {
    path: '/ws',
    autoConnect: false, // Importante: no conectar hasta estar listo
});
