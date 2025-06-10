import { Socket } from 'socket.io';

export type Player = {
  socket: Socket;
  nickname: string;
};

enum RoomState {
  Lobby = 'lobby',
  InGame = 'in_game'
}

export class Room {
  code: string;
  players: Map<string, Player>;
  adminSocketId: string | null = null;

  state: RoomState = RoomState.Lobby;

  constructor(code: string) {
    this.code = code;
    this.players = new Map();
  }

  addPlayer(socket: Socket, nickname: string, isAdmin: boolean) {
    this.players.set(socket.id, { socket, nickname });
    if (isAdmin) {
      this.adminSocketId = socket.id;
    }
  }

  isAdmin(socket: Socket): boolean {
    return this.adminSocketId === socket.id;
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

  getLobbyState() {
    return {
      players: Array.from(this.players.values()).map( p => ({
        nickname: p.nickname,
        socketId: p.socket.id,
        isAdmin: this.isAdmin(p.socket)
      }))
    }
  }

  isEmpty() {
    return this.players.size === 0;
  }

  // TODO: Also modify the redis to reflect this
  startGame() {
    this.state = RoomState.InGame;
  }

  isJoinable() {
    return this.state === RoomState.Lobby;
  }
}
