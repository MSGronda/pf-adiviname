import { Socket } from 'socket.io';
import { gameRoomService } from '../services/game_room_service';
import { DeckService } from '../services/deck_service';
import { Deck } from '../models/cards';
import { WSEvents } from './wsEvents';
import { GamePhase } from '../models/game_room';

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
  phase: GamePhase | null = null;
  secretCardId: string | null = null;
  gameMasterUsername: string | null = null;
  gameMasterSocket: Socket | null = null;
  deck: Deck | null = null;

  private votes: Map<string, Set<string>> = new Map(); // socketId -> Set<cardId>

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

  getInGameState() {
    return {
      gameMaster: {
        nickname: this.gameMasterUsername,
        socketId: this.gameMasterSocket?.id,
        isAdmin: this.gameMasterSocket ? this.isAdmin(this.gameMasterSocket) : false
      },
      deck: {
        id: this.deck?.id,
        title: this.deck?.title,
        theme: this.deck?.theme,
        cards: this.deck?.cards,
        hints: this.deck?.hints,
      }
    }
  }

  isEmpty() {
    return this.players.size === 0;
  }

  async startGame() {
    // Set game as started (so no new players can join)
    this.state = RoomState.InGame;
    this.phase = GamePhase.WaitingForHint
    await gameRoomService.setRoomState(this.code, RoomState.InGame);
    await gameRoomService.initializeGameFlow(this.code);

    // Generate secret card id
    const secretCardId = await gameRoomService.generateSecretCardId(this.code);
    this.secretCardId = secretCardId;

    // Select game master
    this.gameMasterUsername = await gameRoomService.selectGameMaster(this.code);
    if (!this.gameMasterUsername) {
      // TODO: Que pingo hacemos aca
      console.error('No game master found');
      return;
    }
    this.gameMasterSocket = this.getGameMasterSocket(this.gameMasterUsername);

    // Get deck cards and hints
    const deckId = await gameRoomService.getDeckId(this.code);
    this.deck = await DeckService.getDeck(Number(deckId))

    // Send game data to all players
    this.broadcast( WSEvents.GAME_STARTED ,this.getInGameState())

    // Send secret card to game master
    this.gameMasterSocket?.emit(WSEvents.SECRET_CARD, {secretCardId: this.secretCardId} )
  }

  isJoinable() {
    return this.state === RoomState.Lobby;
  }

  getGameMasterSocket(gameMasterNickname: string) {
    for (const player of this.players.values()) {
      if (player.nickname === gameMasterNickname) {
        return player.socket;
      }
    }
    return null;
  }

  async startVotingPhase() {
    // Clear all votes
    this.clearVotes()
    await gameRoomService.clearVotes(this.code)

    // set phase to voting
    this.phase = GamePhase.VotingTime
    await gameRoomService.setRoomPhase(this.code, GamePhase.VotingTime)

    setTimeout(() => {
      this.endVotingPhase()
    }, 30000)
  }

  async endVotingPhase() {

  }


  // -------------- VOTES METHODS --------------

  voteCard(socketId: string, cardId: string, selected: boolean) {
    if (selected) {
      this.pushVoteCard(socketId, cardId)
    } else {
      this.pushUnvoteCard(socketId, cardId)
    }
  }


  pushVoteCard(socketId: string, cardId: string) {
    if (!this.votes.has(socketId)) this.votes.set(socketId, new Set());
    this.votes.get(socketId)!.add(cardId);
  }

  pushUnvoteCard(socketId: string, cardId: string) {
      const userVotes = this.votes.get(socketId);
      userVotes?.delete(cardId);
  }

  getVotes(): Record<string, string[]> {
      const result: Record<string, string[]> = {};
      for (const [socketId, votes] of this.votes.entries()) {
          result[socketId] = Array.from(votes);
      }
      return result;
  }

  clearVotes() {
      this.votes.clear();
  }
}
