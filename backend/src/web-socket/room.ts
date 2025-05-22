import { Socket } from 'socket.io';

export type Player = {
  socket: Socket;
  nickname: string;
};

export class Room {
  code: string;
  players: Map<string, Player>;

  constructor(code: string) {
    this.code = code;
    this.players = new Map();
  }

  addPlayer(socket: Socket, nickname: string) {
    this.players.set(socket.id, { socket, nickname });
  }

  removePlayer(socket: Socket) {
    this.players.delete(socket.id);
  }

  broadcast(event: string, data: object, exceptSocket?: Socket) {
    for (const { socket } of this.players.values()) {
      if (socket !== exceptSocket) {
        socket.emit(event, data);
      }
    }
  }

  isEmpty() {
    return this.players.size === 0;
  }
}
