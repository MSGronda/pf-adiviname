import { Socket, Server as SocketIOServer } from 'socket.io';
import {
    GameRoomDoesNotExistException,
    InvalidJoinGameTokenException,
} from '../exceptions/game_room_exceptions';
import logger from '../logger/logger';
import { GamePhase, RoomState } from '../models/game_room';
import { gameRoomService } from '../services/game_room_service';
import { Room } from './room';
import { WSEvents } from './wsEvents';
import { DeckService } from '../services/deck_service';
import { InvalidDeckException } from '../exceptions/deck_exceptions';

export class WebSocketHandler {
    private logger = logger.child({ label: this.constructor.name });

    private io: SocketIOServer;
    private activeRooms = new Map<string, Room>();
    private socketToRoom = new Map<string, Room>(); // Used for when a socket disconnects, obtain the room eficiently

    constructor(io: SocketIOServer) {
        this.io = io;
    }

    public initialize() {
        this.io.on('connection', (socket: Socket) => {
            this.logger.info(`Client connected [socketId=${socket.id}]`);
            this.registerHandlers(socket);
        });

        this.logger.info('✅ WebSocketHandler initialized');
    }

    private registerHandlers(socket: Socket) {
        socket.on(WSEvents.JOIN_ROOM, async ({ token }) => {
            this.logger.debug(`JOIN_ROOM event received [socketId=${socket.id}]`);
            await this.handleJoinRoom(socket, token);
        });

        socket.on(WSEvents.RECONNECT, async ({ sessionId }) => {
            this.logger.debug(`RECONNECT event received [socketId=${socket.id}]`);
            await this.handleReconnect(socket, sessionId);
        });

        socket.on(WSEvents.KICK_PLAYER, async ({ targetSocket }) => {
            this.logger.debug(`KICK_PLAYER event received [socketId=${socket.id}, targetSocket=${targetSocket}]`);
            await this.handleKickPlayer(socket, targetSocket);
        } )

        socket.on(WSEvents.CHANGE_DECK, async ({ deckId }) => {
            this.logger.debug(`GET_DECKS event received [socketId=${socket.id}]`);
            await this.handleChangeDeck(socket, deckId);
        })

        socket.on(WSEvents.START_GAME, async () => {
            this.logger.debug(`START_GAME event recieved [socketId=${socket.id}]`);
            await this.handleStartGame(socket);
        });

        socket.on(WSEvents.SELECT_HINT, async ({ hint }) => {
            this.logger.debug(`SELECT_HINT event received [socketId=${socket.id}, hint=${hint}]`);
            await this.handleSelectHint(socket, hint);
        });

        socket.on(WSEvents.VOTE_CARD, async ({ cardId, selected }) => {
            this.logger.debug(`VOTE_CARD event received [socketId=${socket.id}, cardId=${cardId}]`);
            await this.handleVoteCard(socket, cardId, selected);
        });

        socket.on(WSEvents.START_NEW_GAME, async () => {
            this.logger.debug(`START_NEW_GAME event received [socketId=${socket.id}]`);
            await this.handleStartNewGame(socket);
        });

        socket.on(WSEvents.GET_PLAYERS, async () => {
            this.logger.debug(`GET_PLAYERS event received [socketId=${socket.id}]`);
            await this.handleGetPlayers(socket);
        });

        socket.on(WSEvents.LEAVE_GAME, async () => {
            this.logger.debug(`LEAVE_GAME event received [socketId=${socket.id}]`);
            await this.handleLeaveGame(socket);
        });

        socket.on(WSEvents.CHAT_MESSAGE, async ({ text }) => {
            this.logger.debug(`CHAT_MESSAGE received [socketId=${socket.id}]`);
            await this.handleChatMessage(socket, text);
        });

        socket.on(WSEvents.GET_CHAT_HISTORY, async () => {
            const room = this.socketToRoom.get(socket.id);
            if (!room) {
                return;
            }

            try {
                const chatHistory = await gameRoomService.getChatMessages(room.code);
                socket.emit(WSEvents.CHAT_HISTORY, { messages: chatHistory });
            } catch (err) {
                this.logger.warn('Failed to load chat history on demand', { roomCode: room.code });
            }
        });

        socket.on('disconnect', () => {
            this.logger.info(`Client disconnected [socketId=${socket.id}]`);
            this.handleDisconnect(socket);
        });
    }

    private async handleJoinRoom(socket: Socket, token: string) {
        try {
            // verrfy token
            const { roomCode, nickname, sessionId, isAdmin } =
                gameRoomService.verifyJoinGameToken(token);
            this.logger.debug(`Join token verified [roomCode=${roomCode}, nickname=${nickname}]`);

            // validate session
            await gameRoomService.validateSession(sessionId);
            this.logger.debug(`Session validated [sessionId=${sessionId}]`);

            socket.data.sessionId = sessionId;
            await gameRoomService.setSocketBinding(sessionId, socket.id);

            // Will throw error if room does not exist or is not joinable etc.
            await gameRoomService.getRoom(roomCode);

            let room = this.activeRooms.get(roomCode);
            if (!room) {
                room = new Room(this.io, roomCode);
                this.activeRooms.set(roomCode, room);
                this.logger.info(`Created new room instance [roomCode=${roomCode}]`);
            }

            room.addPlayer(socket, isAdmin);
            this.socketToRoom.set(socket.id, room); // Track which room this socket belongs to

            this.logger.info(
                `Player joined room [roomCode=${roomCode}, nickname=${nickname}, socketId=${socket.id}]`
            );

            // Send to specific socket that he joined
            socket.emit(WSEvents.JOINED, { roomCode });
            socket.emit(WSEvents.LOBBY_STATE, await room.getLobbyState());

            try {
                const chatHistory = await gameRoomService.getChatMessages(roomCode);
                socket.emit(WSEvents.CHAT_HISTORY, { messages: chatHistory });
            } catch (err) {
                this.logger.warn('Failed to load chat history on join', { roomCode });
            }

            // Notify rest of users that another joined
            room.broadcast(
                WSEvents.USER_JOINED,
                { nickname: nickname, socketId: socket.id, isAdmin: false },
                socket
            );
        } catch (error) {
            if (error instanceof GameRoomDoesNotExistException) {
                this.logger.warn(`Join failed - room does not exist [socketId=${socket.id}]`);
                socket.emit(WSEvents.JOIN_ROOM_ERROR, { message: 'Invalid or expired room code' });
            } else if (error instanceof InvalidJoinGameTokenException) {
                this.logger.warn(`Join failed - invalid token [socketId=${socket.id}]`);
                socket.emit(WSEvents.JOIN_ROOM_ERROR, { message: 'Invalid join token' });
            } // TODO: else if (error instanceof GameRoomNotJoinableException) o algo asi
            else {
                this.logger.error(`Unexpected error in handleJoinRoom [error=${error}]`);
                socket.emit(WSEvents.JOIN_ROOM_ERROR, {
                    message: 'Unexpected error while joining room',
                });
            }
        }
    }

    private async handleReconnect(socket: Socket, sessionId: string) {
        const sessionData = await gameRoomService.getSession(sessionId);
        if (!sessionData) {
            this.logger.warn(`Reconnect failed - session not found [sessionId=${sessionId}]`);
            socket.emit(WSEvents.RECONNECT_ERROR, { message: 'Invalid or expired session ID' });
            return;
        }

        if (!sessionData.used) {
            this.logger.warn(`Reconnect attempted without prior join [sessionId=${sessionId}]`);
            socket.emit(WSEvents.RECONNECT_ERROR, { message: 'Session not ready for reconnect' });
            return;
        }

        const { roomCode, nickname, isAdmin } = sessionData;

        // Check if another socket is already bound
        const existingSocketId = await gameRoomService.getSocketBinding(sessionId);
        if (existingSocketId && existingSocketId !== socket.id) {
            const existingSocket = this.io.sockets.sockets.get(existingSocketId);
            if (existingSocket) {
                this.logger.warn(
                    `Disconnecting previous socket for session [sessionId=${sessionId}, oldSocket=${existingSocketId}]`
                );
                existingSocket.disconnect(true);
            }
        }

        let room = this.activeRooms.get(roomCode);
        if (!room) {
            // Check if room exists in Redis and if it's in a valid state for reconnection
            try {
                const roomState = await gameRoomService.getRoomState(roomCode);
                const players = await gameRoomService.getGameRoomPlayers(roomCode);

                // Only allow reconnection if room is in lobby state or if there are still active players
                if (roomState === 'lobby' || players.length > 0) {
                    room = new Room(this.io, roomCode);
                    this.activeRooms.set(roomCode, room);
                    this.logger.info(
                        `Recreated in-memory room during reconnect [roomCode=${roomCode}, state=${roomState}, players=${players.length}]`
                    );
                } else {
                    this.logger.warn(
                        `Reconnect failed - room not in valid state for reconnection [roomCode=${roomCode}, state=${roomState}]`
                    );
                    socket.emit(WSEvents.RECONNECT_ERROR, {
                        message: 'Room is no longer available for reconnection',
                    });
                    return;
                }
            } catch (error) {
                this.logger.warn(
                    `Reconnect failed - room not found in Redis [roomCode=${roomCode}, error=${error}]`
                );
                socket.emit(WSEvents.RECONNECT_ERROR, { message: 'Room no longer exists' });
                return;
            }
        }

        // Add player socket to room and in redis
        room.addPlayer(socket, isAdmin);
        await gameRoomService.addPlayerToRoom(room.code, nickname, isAdmin);

        // Check if reconnecting player is admin or game master and update socket references if needed
        if (isAdmin) {
            await room.updateAdminSocket(socket);
        }

        // Check if reconnecting player is the current game master
        const currentGameMaster = await gameRoomService.getCurrentGameMaster(room.code);
        if (currentGameMaster === nickname) {
            await room.updateGameMasterSocket(socket);
        }

        const sockets = await this.io.in(room.code).fetchSockets();
        const playerCount = sockets.length;
        const gmConnected = await room.isGameMasterConnected();
        const state = await gameRoomService.getRoomState(room.code);

        // Admin reconnected in lobby
        if (isAdmin && state === RoomState.Lobby) {
            await room.endReconnectionTimer();
        }

        // GM or second player reconnects in gameplay
        if (playerCount > 1 && gmConnected) {
            await room.endReconnectionTimer();
        }

        // set socket binding just like in handle join room
        socket.data.sessionId = sessionId;
        await gameRoomService.setSocketBinding(sessionId, socket.id);

        this.socketToRoom.set(socket.id, room);

        this.logger.info(
            `Player reconnected [roomCode=${roomCode}, nickname=${nickname}, socketId=${socket.id}]`
        );

        socket.emit(WSEvents.RECONNECTED, { roomCode });
        await room.sendReconnectionData(socket, nickname);

        try {
            const chatHistory = await gameRoomService.getChatMessages(room.code);
            socket.emit(WSEvents.CHAT_HISTORY, { messages: chatHistory });
        } catch (err) {
            this.logger.warn('Failed to load chat history on reconnect', { roomCode });
        }

        room.broadcast(WSEvents.USER_JOINED, { nickname, socketId: socket.id, isAdmin }, socket);
    }

    private async handleKickPlayer(socket: Socket, targetSocketId: string) {
        const room = this.socketToRoom.get(socket.id);
        if (!room) {
            return;
        }

        if (!await room.isAdmin(socket)) {
            socket.emit(WSEvents.GAME_ERROR, {
                message: 'Solo el admin puede eliminar a jugadores.',
            });
            return;
        }

        const state = await gameRoomService.getRoomState(room.code);
        if (state !== RoomState.Lobby) {
             socket.emit(WSEvents.GAME_ERROR, {
                message: 'Solo se pueden eliminar jugadores en el lobby',
            });
        }

        // Asegurar que nickname y socketId sean del mismo jugador
        const sockets = await this.io.in(room.code).fetchSockets();
        const targetSocket = sockets.find(s => s.id === targetSocketId);
        
        if (!targetSocket) {
             socket.emit(WSEvents.GAME_ERROR, {
                message: 'Jugador no encontrado en la sala.',
            });
            return;
        }

        const targetSession = await gameRoomService.getSession(targetSocket.data.sessionId);

        if (!targetSession) {
             socket.emit(WSEvents.GAME_ERROR, {
                message: 'Informacion del jugador no encontrada',
            });
            return;
        }

        if (targetSession.isAdmin) {
             socket.emit(WSEvents.GAME_ERROR, {
                message: 'El admin no se puede eliminar a si mismo',
            });
            return;
        }

        // Need to remove from room despite handle disconnect doing it because deleting the session causes concurrency problems
        await gameRoomService.removePlayerFromRoom(room.code, targetSocket.data.sessionId);
        await gameRoomService.deleteSession(room.code, targetSocket.data.sessionId);     

        targetSocket.emit(WSEvents.PLAYER_KICKED, { message: 'Has sido expulsado de la sala.'});

        targetSocket.disconnect(true); // Handle disconnect will handle removal from room and redis except session
    }

    private async handleChangeDeck(socket: Socket, deckId: number) {
        const room = this.socketToRoom.get(socket.id);
        if (!room) {
            return;
        }

        if (!(await room.isAdmin(socket))) {
            socket.emit(WSEvents.GAME_ERROR, {
                message: 'Solo el admin puede cambiar el mazo.',
            });
            return;
        }

        const state = await gameRoomService.getRoomState(room.code);

        if(state !== RoomState.Lobby) {
            socket.emit(WSEvents.GAME_ERROR, {
                message: 'Solo se puede cambiar el mazo en el lobby',
            });
            return;
        }

        // Verificar que exista deck
        let deck = null;
        try {
            deck = await DeckService.getDeck(deckId);
        } catch (error: any) {
            //InvalidDeckException
            socket.emit(WSEvents.GAME_ERROR, {
                message: 'El deck no existe',
            });
            return;
        }

        await gameRoomService.changeDeckId(room.code, deckId.toString());
        await DeckService.storeDeckInRedis(deck);

        // Notify clients of the new deck, and refresh lobby state so UI reflects it
        room.broadcast(WSEvents.DECK_CHANGED, { deck: deck });
        socket.emit(WSEvents.LOBBY_STATE, await room.getLobbyState());
        room.broadcast(WSEvents.LOBBY_STATE, await room.getLobbyState(), socket);
    } 


    private async handleStartGame(socket: Socket) {
        const room = this.socketToRoom.get(socket.id);
        if (!room) {
            return;
        }

        if (!(await room.isAdmin(socket))) {
            socket.emit(WSEvents.GAME_ERROR, {
                message: 'Solo el admin puede iniciar la partida.',
            });
            return;
        }

        const players = await gameRoomService.getGameRoomPlayers(room.code);
        if (players.length < 2) {
            socket.emit(WSEvents.GAME_ERROR, {
                message: 'Se necesitan al menos 2 jugadores para comenzar.',
            });
            return;
        }

        await room.startGame();
    }

    private async handleSelectHint(socket: Socket, hint: string) {
        const room = this.socketToRoom.get(socket.id);
        if (!room) {
            return;
        }

        const isGm = await room.isGameMaster(socket);
        if (!isGm) {
            socket.emit(WSEvents.GAME_ERROR, {
                message: 'Solo el Game Master puede seleccionar pistas.',
            });
            return;
        }

        const currentPhase = await gameRoomService.getRoomPhase(room.code);
        if (currentPhase !== GamePhase.WaitingForHint) {
            socket.emit(WSEvents.GAME_ERROR, {
                message: 'No se puede seleccionar una pista en esta fase.',
            });
            return;
        }

        const hintIndex = await gameRoomService.pushSelectedHint(room.code, hint);
        await gameRoomService.setRoomPhase(room.code, GamePhase.HintSelected);
        room.broadcast(WSEvents.HINT_SELECTED, { hintIndex, hint });

        // Small pause before discussion
        setTimeout(() => {
            room.startDiscussionPhase();
        }, 2000);
    }

    // Variable selected is for determining if the player voted for the card or undid it
    private async handleVoteCard(socket: Socket, cardId: string, selected: boolean) {
        const room = this.socketToRoom.get(socket.id);
        if (!room) {
            return;
        }

        if (await room.isGameMaster(socket)) {
            socket.emit(WSEvents.GAME_ERROR, { message: 'El game master no puede votar cartas' });
            return;
        }

        // Check voting phase
        const currentPhase = await gameRoomService.getRoomPhase(room.code);
        if (currentPhase !== GamePhase.VotingTime) {
            socket.emit(WSEvents.GAME_ERROR, {
                message: 'No se puede seleccionar una carta en esta fase.',
            });
            return;
        }

        const sessionId = socket.data.sessionId;
        const session = await gameRoomService.getSession(sessionId);
        const nickname = session?.nickname || 'Unknown';

        this.logger.info(
            `Vote received: ${nickname} ${selected ? 'voted for' : 'unvoted'} card ${cardId}`,
            { nickname, cardId, selected, roomCode: room.code }
        );

        // save vote to redis and memory
        const realized = await gameRoomService.voteCard(room.code, nickname, cardId, selected);

        // broadcast to the rest the voted card
        if (realized) {
            room.broadcast(WSEvents.CARD_VOTED, {
                nickname: nickname,
                cardId: cardId,
                selected: selected,
            });
        }
        this.logger.info(
            `Broadcasted CARD_VOTED event: ${nickname} ${selected ? 'voted for' : 'unvoted'} card ${cardId}`,
            { nickname, cardId, selected, roomCode: room.code }
        );
    }

    private async handleStartNewGame(socket: Socket) {
        const room = this.socketToRoom.get(socket.id);
        if (!room) {
            this.logger.warn('No room found for socket in handleStartNewGame', {
                socketId: socket.id,
            });
            socket.emit(WSEvents.GAME_ERROR, { message: 'No estás en una sala.' });
            return;
        }
        // check if admin emited event
        if (!(await room.isAdmin(socket))) {
            socket.emit(WSEvents.GAME_ERROR, {
                message: 'Solo el admin puede comenzar la partida nueva.',
            });
            return;
        }
        // check that game is in game ended phase
        const game_phase = await gameRoomService.getRoomPhase(room.code);
        if (game_phase !== GamePhase.GameEnded) {
            // can only start new game if it has ended
            socket.emit(WSEvents.GAME_ERROR, {
                message: 'No se puede comenzar una nueva partida si la anterior no termino',
            });
            return;
        }

        // clear game data
        await gameRoomService.clearVotes(room.code);
        await gameRoomService.clearDiscardedCards(room.code);
        await gameRoomService.clearHints(room.code);
        await gameRoomService.clearSecretCard(room.code);
        await gameRoomService.clearGamePhase(room.code);

        // set room state to lobby
        await gameRoomService.setRoomState(room.code, RoomState.Lobby);

        // broadcast message
        await room.startNewGame();
    }

    private async handleGetPlayers(socket: Socket) {
        this.logger.debug('GET_PLAYERS request received from socket', { socketId: socket.id });
        const room = this.socketToRoom.get(socket.id);
        if (!room) {
            this.logger.warn('No room found for socket in handleGetPlayers', {
                socketId: socket.id,
            });
            socket.emit(WSEvents.GAME_ERROR, { message: 'No estás en una sala.' });
            return;
        }

        this.logger.debug('Getting players for room', { roomCode: room.code });
        try {
            const players = await gameRoomService.getGameRoomPlayers(room.code);
            this.logger.debug('Players retrieved', {
                roomCode: room.code,
                playerCount: players.length,
            });
            socket.emit(WSEvents.PLAYERS_LIST, { players });
            this.logger.debug('PLAYERS_LIST event sent to socket', {
                socketId: socket.id,
                roomCode: room.code,
            });
        } catch (error) {
            this.logger.error('Error getting players', {
                roomCode: room.code,
                error: error instanceof Error ? error.message : String(error),
                stack: error instanceof Error ? error.stack : undefined,
            });
            socket.emit(WSEvents.GAME_ERROR, {
                message: 'Error al obtener la lista de jugadores.',
            });
        }
    }

    private async handleLeaveGame(socket: Socket) {
        this.logger.debug('LEAVE_GAME request received from socket', { socketId: socket.id });
        const room = this.socketToRoom.get(socket.id);
        if (!room) {
            this.logger.warn('No room found for socket in handleLeaveGame', {
                socketId: socket.id,
            });
            socket.emit(WSEvents.GAME_ERROR, { message: 'No estás en una sala.' });
            return;
        }

        const sessionId = socket.data.sessionId;
        if (!sessionId) {
            this.logger.warn('No session ID for socket in handleLeaveGame', {
                socketId: socket.id,
            });
            socket.emit(WSEvents.GAME_ERROR, { message: 'Sesión inválida.' });
            return;
        }

        try {
            // Get player nickname before removing
            const session = await gameRoomService.getSession(sessionId);
            const nickname = session?.nickname || 'Unknown';
            this.logger.info('Player leaving game', {
                nickname,
                roomCode: room.code,
                socketId: socket.id,
            });

            // Notify the leaving player first (so they can handle redirection)
            this.logger.debug(
                'Sending PLAYER_LEFT_GAME to leaving player with isLeavingPlayer: true',
                { nickname, roomCode: room.code }
            );
            socket.emit(WSEvents.PLAYER_LEFT_GAME, {
                nickname,
                socketId: socket.id,
                message: `${nickname} abandonó la partida`,
                isLeavingPlayer: true,
            });

            // Give the frontend time to process the event
            this.logger.debug('Waiting 200ms for frontend to process', { roomCode: room.code });
            await new Promise(resolve => setTimeout(resolve, 200));

            // Remove from room
            this.logger.debug('Removing player from room', { roomCode: room.code, nickname });
            room.removePlayer(socket);
            this.socketToRoom.delete(socket.id);

            // Notify other players
            this.logger.debug('Notifying other players', { roomCode: room.code, nickname });
            room.broadcast(WSEvents.USER_LEFT, { socketId: socket.id });
            room.broadcast(WSEvents.PLAYER_LEFT_GAME, {
                nickname,
                socketId: socket.id,
                message: `${nickname} abandonó la partida`,
                isLeavingPlayer: false,
            });

            // Clean up Redis
            this.logger.debug('Cleaning up Redis', { roomCode: room.code, sessionId });
            await gameRoomService.clearSocketBinding(sessionId);
            await gameRoomService.removePlayerFromRoom(room.code, sessionId);

            // Disconnect the socket after ensuring the event was sent
            this.logger.debug('Disconnecting socket in 300ms', {
                roomCode: room.code,
                socketId: socket.id,
            });
            setTimeout(() => {
                socket.disconnect(true);
            }, 300);

            this.logger.info(
                `Player left game [roomCode=${room.code}, nickname=${nickname}, socketId=${socket.id}]`
            );

            // If admin leaves in lobby, close room for all
            const state = await gameRoomService.getRoomState(room.code);
            const isAdmin = await room.isAdmin(socket);
            if (isAdmin && state === RoomState.Lobby) {
                this.logger.info('Admin left in lobby, closing room for all', { roomCode: room.code });
                // Disconnect all sockets in the room
                room.broadcast(WSEvents.ROOM_CLOSED, { message: 'El admin ha abandonado la sala. La sala se cerrará.' });
                const sockets = await this.io.in(room.code).fetchSockets();
                // When the last socket disconnects, it will clean up room
                // No need to do delete room here
                for (const s of sockets) {
                    s.disconnect(true);
                }
                return;
            }


            // check if GM left or only one player left
            const playerCount = await room.getPlayerCount();
            const isGameMaster = await room.isGameMaster(socket);
            const phase = await gameRoomService.getRoomPhase(room.code); 
            if (state === RoomState.InGame && phase !== GamePhase.GameEnded && (playerCount === 1 || isGameMaster)) {
                // End game immediately
                room.clearTimerIntervals(); // Clear any existing timers
                await room.endGameDoToInactivity();
            }

             // Delete player's session after using it to see if he is admin and/or game master
            await gameRoomService.deleteSession(room.code, sessionId);

            // If room is empty, clean it up
            if (await room.isEmpty()) {
                this.logger.info(
                    `Room is empty after player left, deleting [roomCode=${room.code}]`
                );
                room.clearTimerIntervals(); // Borrar timers antes de eliminar sala
                this.activeRooms.delete(room.code);

                // Check if we should also clean up Redis
                try {
                    await gameRoomService.deleteRoom(room.code);
                } catch (error) {
                    this.logger.warn(
                        `Error checking room state for cleanup [roomCode=${room.code}, error=${error}]`
                    );
                }
            }
        } catch (error) {
            this.logger.error('Error leaving game', {
                roomCode: room.code,
                error: error instanceof Error ? error.message : String(error),
                stack: error instanceof Error ? error.stack : undefined,
            });
            socket.emit(WSEvents.GAME_ERROR, { message: 'Error al abandonar la partida.' });
        }
    }

    private async handleDisconnect(socket: Socket) {
        const sessionId = socket.data.sessionId;
        if (!sessionId) {
            return;
        }

        const room = this.socketToRoom.get(socket.id);
        if (!room) {
            return;
        }

        room.removePlayer(socket);
        this.socketToRoom.delete(socket.id);

        const playerCount = await room.getPlayerCount();
        const isGameMaster = await room.isGameMaster(socket);
        const state = await gameRoomService.getRoomState(room.code);
        const phase = await gameRoomService.getRoomPhase(room.code);

        const isAdmin = await room.isAdmin(socket);

        // Admin disconnects in Lobby
        if (state === RoomState.Lobby && isAdmin) {
            await room.startAdminLobbyReconnectionTimer();
        }

        // GM or only 1 player in gameplay
        if (state === RoomState.InGame && phase !== GamePhase.GameEnded && playerCount === 1) {
            await room.startReconnectionTimer('No hay suficientes jugadores conectados');
        } else if (state === RoomState.InGame && phase !== GamePhase.GameEnded && isGameMaster) {
            await room.startReconnectionTimer('El Game Master se ha desconectado');
        }

        const storedSocketId = await gameRoomService.getSocketBinding(sessionId);
        if (storedSocketId === socket.id) {
            await gameRoomService.clearSocketBinding(sessionId);
            await gameRoomService.removePlayerFromRoom(room.code, sessionId);
            this.logger.debug(`Removed player from Redis [sessionId=${sessionId}]`);
        }

        if (await room.isEmpty()) {
            // Si la sala está vacía, evaluar si corresponde eliminarla
            const attempting = await gameRoomService.getAttemptingReconnect(room.code);

            if (state === RoomState.Lobby && attempting) {
                // En lobby y esperando reconexión del admin: no eliminar aún
                this.logger.info(
                    `Room is empty but awaiting admin reconnection, skipping delete [roomCode=${room.code}]`
                );
            } else {
                // Sin sockets en room
                this.logger.info(`Room is empty after disconnect, deleting [roomCode=${room.code}]`);
                room.clearTimerIntervals(); // Borrar timers antes de eliminar sala
                this.activeRooms.delete(room.code);

                // Check if we should also clean up Redis
                try {
                    await gameRoomService.deleteRoom(room.code);
                } catch (error) {
                    this.logger.warn(
                        `Error checking room state for cleanup after disconnect [roomCode=${room.code}, error=${error}]`
                    );
                }
            }
        } else {
            this.logger.info(`Player left room [roomCode=${room.code}, socketId=${socket.id}]`);
            const session = await gameRoomService.getSession(sessionId);
            const nickname = session?.nickname || 'Unknown';

            room.broadcast(WSEvents.USER_LEFT, { socketId: socket.id });
            room.broadcast(WSEvents.PLAYER_LEFT_GAME, {
                nickname,
                socketId: socket.id,
                message: `${nickname} abandonó la partida`,
                isLeavingPlayer: false,
            });
        }
    }

    private async handleChatMessage(socket: Socket, text: string) {
        const room = this.socketToRoom.get(socket.id);
        if (!room) {
            return;
        }

        const sessionId = socket.data.sessionId;
        const session = await gameRoomService.getSession(sessionId);
        const nickname = session?.nickname || 'Unknown';

        try {
            await gameRoomService.pushChatMessage(room.code, nickname, socket.id, text);

            const messagePayload = {
                nickname: nickname,
                senderSocketId: socket.id,
                text: text.length > 500 ? text.substring(0, 500) : text,
                timestamp: Date.now(),
            };

            room.broadcast(WSEvents.CHAT_MESSAGE_BROADCAST, messagePayload, socket);
        } catch (error) {
            this.logger.error('Error handling chat message', { error, roomCode: room.code });
        }
    }
}
