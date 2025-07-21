import { Socket } from 'socket.io';
import { GameRoomService } from '../services/game_room_service';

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
  secretCardId: string | null = null;
  gameMasterSocketId: string | null = null;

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

  async startGame(gameRoomService: GameRoomService) {
    // Set game as started (so no new players can join)
    this.state = RoomState.InGame;
    await gameRoomService.setRoomState(this.code, RoomState.InGame);

    // Generate secret card id
    const secretCardId = await gameRoomService.generateSecretCardId(this.code);
    this.secretCardId = secretCardId;

    // Select game master
    const gameMaster = await gameRoomService.selectGameMaster(this.code);
    if (!gameMaster) {
      // TODO: Que pingo hacemos aca
      console.error('No game master found');
      return;
    }
    this.gameMasterSocketId = this.getGameMasterSocketId(gameMaster);

    // Send game data to all players
    
  }

  isJoinable() {
    return this.state === RoomState.Lobby;
  }

  getGameMasterSocketId(gameMasterNickname: string) {
    for (const player of this.players.values()) {
      if (player.nickname === gameMasterNickname) {
        return player.socket.id;
      }
    }
    return null;
  }
}
