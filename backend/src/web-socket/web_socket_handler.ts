import { Server as SocketIOServer, Socket } from 'socket.io';
import redis from '../database/redis_client';
import { ACTIVE_ROOM_CODES } from '../services/game_room_service';
import { Room } from './room';
import { WSEvents } from './wsEvents';

const activeRooms = new Map<string, Room>();
const socketToRoom = new Map<string, Room>(); // Used for when a socket disconnects, obtain the room eficiently

export const setupWebSocket = (io: SocketIOServer) => {
  io.on('connection', (socket: Socket) => {
    console.log('Client connected');

    socket.on(WSEvents.JOIN_ROOM, async ({ roomCode, nickname }) => {
      const exists = await redis.sismember(ACTIVE_ROOM_CODES, roomCode);
      if (!exists) {
        socket.emit(WSEvents.ERROR, { message: 'Invalid or expired room code' });
        return;
      }

      let room = activeRooms.get(roomCode);
      if (!room) {
        room = new Room(roomCode);
        activeRooms.set(roomCode, room);
      }

      room.addPlayer(socket, nickname);
      socketToRoom.set(socket.id, room); // Track which room this socket belongs to

      // Send to specific socket that he joined
      socket.emit(WSEvents.JOINED, { roomCode });
      // Notify rest of users that another joined
      room.broadcast(WSEvents.USER_JOINED, { nickname }, socket);

    });

    // socket.on('message', async (msg) => {
    //   try {

    //     const data = JSON.parse(msg.toString());

    //     // ------------------- JOIN ROOM -------------------
    //     if (data.type === WSEvents.JOIN_ROOM) {
    //       const { roomCode, nickname } = data;

    //       const exists = await redis.sismember(ACTIVE_ROOM_CODES, roomCode);
    //       if (!exists) {
    //         socket.send(JSON.stringify({ type: WSEvents.ERROR, message: 'Invalid or expired room code' }));
    //         return;
    //       }

    //       if (!activeRooms.has(roomCode)) {
    //         activeRooms.set(roomCode, new Room(roomCode));
    //       }
    //       const room = activeRooms.get(roomCode)!;
    //       room.addPlayer(socket, nickname);
    //       socketToRoom.set(socket.id, room); // Track which room this socket belongs to

    //       // Send to specific socket that he joined
    //       socket.send(JSON.stringify({ type: WSEvents.JOINED, roomCode }));
    //       // Notify rest of users that another joined
    //       room.broadcast(WSEvents.USER_JOINED, { nickname }, socket);
    //     }

    //     // Handle other message types like "start_game", "submit_clue" etc.

    //   } catch (e) {
    //     console.error('Error parsing message:', e);
    //     socket.send(JSON.stringify({ type: WSEvents.ERROR, message: 'Malformed message' }));
    //   }
    // });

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

