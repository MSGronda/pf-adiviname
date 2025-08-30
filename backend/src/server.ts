import { createAdapter } from '@socket.io/redis-adapter';
import http from 'http';
import Redis from 'ioredis';
import { Server as SocketIOServer } from 'socket.io';
import appInstance from './app';
import Environment from './environment/environment';
import { log } from './logger/logger';
import { WebSocketHandler } from './web-socket/web_socket_handler';

const app = appInstance.getApp();
const server = http.createServer(app);

const io = new SocketIOServer(server, {
    cors: {
        origin: Environment.clientUrl,
        methods: ['GET', 'POST'],
        credentials: true,
    },
    path: '/ws',
});

// Configure Socket.IO Redis adapter for multi-instance scaling
const pubClient = new Redis({ host: Environment.redis.host, port: Environment.redis.port });
const subClient = pubClient.duplicate();
io.adapter(createAdapter(pubClient, subClient));

const wsHandler = new WebSocketHandler(io);
wsHandler.initialize();

async function startWithFallback() {
    const startPort =
        typeof Environment.port === 'string'
            ? parseInt(Environment.port as string, 10)
            : (Environment.port as number);
    const maxAttempts = 20;
    let port = startPort;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
            await new Promise<void>((resolve, reject) => {
                const onError = (err: NodeJS.ErrnoException) => {
                    if (err && err.code === 'EADDRINUSE') {
                        server.removeListener('listening', onListening);
                        reject(err);
                    } else {
                        reject(err);
                    }
                };
                const onListening = () => {
                    server.removeListener('error', onError);
                    resolve();
                };
                server.once('error', onError);
                server.once('listening', onListening);
                server.listen(port);
            });
            log.info(`Server is running at http://localhost:${port}`, { port, attempt });
            return;
        } catch (err) {
            if ((err as NodeJS.ErrnoException).code === 'EADDRINUSE') {
                port += 1;
                continue;
            }
            throw err;
        }
    }
    log.error(`Failed to bind to any port in range ${startPort}..${port}`, {
        startPort,
        finalPort: port,
        maxAttempts,
    });
}

startWithFallback().catch(err => {
    log.error('Failed to start server', { error: err.message, stack: err.stack });
    process.exit(1);
});
