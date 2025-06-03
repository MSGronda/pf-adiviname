import { Server as SocketIOServer, Socket } from 'socket.io';
import redis from '../database/redis_client';
import { Room } from './room';
import { WSEvents } from './wsEvents';
import { gameRoomService } from '../services/game_room_service';
import { GameRoomDoesNotExistException, InvalidJoinGameTokenException } from '../exceptions/game_room_exceptions';

const activeRooms = new Map<string, Room>();
const socketToRoom = new Map<string, Room>(); // Used for when a socket disconnects, obtain the room eficiently

export const setupWebSocket = (io: SocketIOServer) => {
  io.on('connection', (socket: Socket) => {
    console.log('Client connected');

    socket.on(WSEvents.JOIN_ROOM, async ({ token }) => {
      try {
        // verrfy token
        const { roomCode, nickname, sessionId } = gameRoomService.verifyJoinGameToken(token);

        // validate session
        await gameRoomService.validateSession(sessionId);

        // Will throw error if room does not exist or is not joinable etc.
        const roomInfo = await gameRoomService.getRoom(roomCode);

        let room = activeRooms.get(roomCode);
        if (!room) {
          room = new Room(roomCode);
          activeRooms.set(roomCode, room);
        }

        room.addPlayer(socket, nickname);
        socketToRoom.set(socket.id, room); // Track which room this socket belongs to

        // Send to specific socket that he joined
        socket.emit(WSEvents.JOINED, { roomCode });
        // TODO: notify socket of current state of room
        // Notify rest of users that another joined
        room.broadcast(WSEvents.USER_JOINED, { nickname }, socket);

      } catch (error) {
        if (error instanceof GameRoomDoesNotExistException) {
          socket.emit(WSEvents.ERROR, { message: 'Invalid or expired room code' });
        } else if( error instanceof InvalidJoinGameTokenException){
          socket.emit(WSEvents.ERROR, {message: 'Invalid join token'})
        } // TODO: else if (error instanceof GameRoomNotJoinableException) o algo asi
        else {
          console.error('Unexpected error on join:', error);
          socket.emit(WSEvents.ERROR, { message: 'Unexpected error while joining room' });
        }
      }
    });


    socket.on('disconnect', () => {
      const room = socketToRoom.get(socket.id);
      if (!room) return;

      room.removePlayer(socket)
      socketToRoom.delete(socket.id)

      if (room.isEmpty()) {
        activeRooms.delete(room.code)
      } else {
        room.broadcast(WSEvents.USER_LEFT, { socketId: socket.id })
      }
    });
  });

  console.log('✅ WebSocket server ready');
};

