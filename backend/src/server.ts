import Environment from './environment/environment'
import appInstance from "./app";
import http, { Server } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { setupWebSocket } from './web-socket/web_socket_handler';

const app = appInstance.getApp();
const server = http.createServer(app);

const io = new SocketIOServer(server, {
    cors: {
        origin: Environment.clientUrl,
        methods: ["GET", "POST"],
        credentials: true
    }
});

setupWebSocket(io);


server.listen(Environment.port, () => {
    console.log(`Server is running at http://localhost:${Environment.port}`);
});