import { Socket } from 'socket.io';
import { gameRoomService } from '../services/game_room_service';
import { DeckService } from '../services/deck_service';
import { Deck } from '../models/cards';
import { WSEvents } from './wsEvents';
import { GamePhase } from '../models/game_room';


enum RoomState {
  Lobby = 'lobby',
  InGame = 'in_game'
}

export class Room {
  code: string;
  sockets: Map<string, Socket>;
  adminSocket: Socket | null = null;

  gameMasterSocket: Socket | null = null;

  constructor(code: string) {
    this.code = code;
    this.sockets = new Map();
  }

  addPlayer(socket: Socket, isAdmin: boolean) {
    this.sockets.set(socket.id, socket);
    if (isAdmin) {
      this.adminSocket = socket;
    }
  }

  isAdmin(socket: Socket): boolean {
    return this.adminSocket?.id === socket.id;
  }

  removePlayer(socket: Socket) {
    this.sockets.delete(socket.id);
  }

  broadcast(event: string, data: object, exceptSocket?: Socket) {
    for (const socket of this.sockets.values()) {
      if (socket !== exceptSocket) {
        socket.emit(event, data);
      }
    }
  }

  async getLobbyState() {
    const playerStates = await Promise.all(
      Array.from(this.sockets.values()).map(async (socket) => {
        const sessionId = socket.data.sessionId;
        let nickname = 'Unknown';
  
        if (sessionId) {
          const session = await gameRoomService.getSession(sessionId);
          if (session?.nickname) {
            nickname = session.nickname;
          }
        }
  
        return {
          socketId: socket.id,
          nickname,
          isAdmin: this.isAdmin(socket)
        };
      })
    );

    console.log(playerStates)
  
    return {
      players: playerStates
    };
  }

  getInGameState(gameMasterNickname:string, deck: Deck) {
    return {
      gameMaster: {
        nickname: gameMasterNickname, // TODO: change to obtain gameMasterNickname from redis? to handle reconnect?
        socketId: this.gameMasterSocket?.id,
        isAdmin: this.gameMasterSocket ? this.isAdmin(this.gameMasterSocket) : false
      },
      deck: {
        id: deck.id,
        title: deck.title,
        theme: deck.theme,
        cards: deck.cards,
        hints: deck.hints,
      }
    }
  }

  isEmpty() {
    return this.sockets.size === 0;
  }

  async startGame() {
    // Set game as started (so no new players can join)
    await gameRoomService.setRoomState(this.code, RoomState.InGame);
    await gameRoomService.initializeGameFlow(this.code);  // Sets phase to waiting for hint and initialized fields

    // Generate secret card id
    const secretCardId = await gameRoomService.generateSecretCardId(this.code);

    // Select game master
    const gameMasterUsername = await gameRoomService.selectGameMaster(this.code);
    if (!gameMasterUsername) {
      // TODO: Que pingo hacemos aca
      console.error('No game master found');
      return;
    }
    this.gameMasterSocket = await this.getGameMasterSocket(gameMasterUsername);

    // Get deck cards and hints
    const deckId = await gameRoomService.getDeckId(this.code);
    const deck = await DeckService.getDeck(Number(deckId))

    // Send game data to all players
    this.broadcast( WSEvents.GAME_STARTED ,this.getInGameState(gameMasterUsername, deck))

    // Send secret card to game master
    this.gameMasterSocket?.emit(WSEvents.SECRET_CARD, {secretCardId: secretCardId} )
  }

  // isJoinable() {
  //   return this.state === RoomState.Lobby;
  // }

  async getGameMasterSocket(gameMasterNickname: string) {
    for (const socket of this.sockets.values()) {
      const sessionId = socket.data.sessionId;
      if (!sessionId) continue;
  
      const session = await gameRoomService.getSession(sessionId);
      if (session?.nickname === gameMasterNickname) {
        return socket;
      }
    }
  
    return null;
  }

  async startVotingPhase() {
    // Clear all votes
    await gameRoomService.clearVotes(this.code)

    // set phase to voting
    await gameRoomService.setRoomPhase(this.code, GamePhase.VotingTime)

    setTimeout(async () => {
      await this.endVotingPhase()
    }, 30000)
  }

  async endVotingPhase() {

  }
}
