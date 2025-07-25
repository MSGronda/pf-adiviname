import { Socket } from 'socket.io';
import { gameRoomService } from '../services/game_room_service';
import { DeckService } from '../services/deck_service';
import { Deck } from '../models/cards';
import { WSEvents } from './wsEvents';
import { GamePhase, RoomState } from '../models/game_room';




const TOTAL_CARD_AMOUNT = 16;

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

  async sendReconnectionData(socket: Socket, nickname: string) {
    const status = await gameRoomService.getRoomState(this.code);

    if (status === RoomState.Lobby) {
      socket.emit(WSEvents.LOBBY_STATE, await this.getLobbyState());
      return;
    } 
    // In game
    const phase = await gameRoomService.getRoomPhase(this.code);
    const deckId = await gameRoomService.getDeckId(this.code);
    if (deckId === null){
      return;
    }
    const deck = await DeckService.getDeck(deckId);
    const discardedCards = await gameRoomService.getDiscardedCards(this.code);
    const selectedHints = await gameRoomService.getHints(this.code);

    const basePayload = {
      phase,
      deck,
      discardedCards,
      selectedHints,
    };

    switch (phase) {
      case GamePhase.WaitingForHint:
        socket.emit(WSEvents.GAME_STATE, basePayload);
        break;

      case GamePhase.HintSelected:
      case GamePhase.DiscussionTime:
        const selectedHint = selectedHints[selectedHints.length - 1]; // get last hint
        socket.emit(WSEvents.GAME_STATE, {
          ...basePayload,
          selectedHint,
        });
        break;

      case GamePhase.VotingTime:
        const allVotes = await gameRoomService.getAllVotes(this.code);
        const yourVotes = allVotes[nickname] || null;
        socket.emit(WSEvents.GAME_STATE, {
          ...basePayload,
          votes: allVotes,
          yourVotes,
          // quorum: await gameRoomService.getQuorum(this.code),
        });
        break;

      case GamePhase.RoundResults:
        // Do we need something like this?
        // const discardedThisRound = await gameRoomService.getLastRoundDiscards(this.code);
        // socket.emit(WSEvents.GAME_STATE, {
        //   ...basePayload,
        //   discardedThisRound,
        // });
        socket.emit(WSEvents.GAME_STATE, basePayload);
        break;

      case GamePhase.GameEnded:
        const secretCard = await gameRoomService.getSecretCardId(this.code);
        if (!secretCard) {
          // TODO change something idk
          return;
        }
        const isVictory = this.isVictory(discardedCards, secretCard);
        const result = {
          result: isVictory ? 'win' : 'loss',
          secretCardId: secretCard,
        };

        socket.emit(WSEvents.GAME_ENDED, {
          ...basePayload,
          result
        });
        break;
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
    if (!deckId){
      return;
    }
    const deck = await DeckService.getDeck(deckId)

    // Send game data to all players
    this.broadcast( WSEvents.GAME_STARTED ,this.getInGameState(gameMasterUsername, deck))

    // Send secret card to game master
    this.gameMasterSocket?.emit(WSEvents.SECRET_CARD, {secretCardId: secretCardId} )
  }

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
    this.broadcast(WSEvents.VOTING_TIME, {timeLeft: 30});

    setTimeout(async () => {
      // waits 30 seconds and then move to end voting phase
      await this.endVotingPhase()
    }, 30000)
  }

  async endVotingPhase() {
    // set phase to round results
    await gameRoomService.setRoomPhase(this.code, GamePhase.RoundResults);
    this.broadcast(WSEvents.VOTING_ENDED, {})

    // get all votes
    const votesMap = await gameRoomService.getAllVotes(this.code);

    // TODO: check that votes are from current players or assume they are?
    const players = await gameRoomService.getGameRoomPlayers(this.code)
    const votingUserCount = players.length - 1; // Game master doesn't vote

    // Tally votes
    const voteCounts: Record<string, number> = {}

    for (const cardIds of Object.values(votesMap)) {
      for (const cardId of cardIds) {
        voteCounts[cardId] = (voteCounts[cardId] || 0) + 1;
      }
    }

    const quorum = Math.floor(votingUserCount / 2) + 1;

    const discardedThisRound: string[] = [];

    for (const [cardId, count] of Object.entries(voteCounts)) {
        if (count >= quorum) {
          discardedThisRound.push(cardId);
        }
    }

    if (discardedThisRound.length > 0 ){
      await gameRoomService.addDiscardedCards(this.code, discardedThisRound);
    }

    // Broadcast results
    const results = {
        discarded: discardedThisRound,
        totalVotes: voteCounts,
        quorum,
    };

    this.broadcast(WSEvents.DISCARDED_CARDS, results);

    // Was secret card discarded check
    const secretCard = await gameRoomService.getSecretCardId(this.code);
    if (!secretCard) {
      // Todo que pingo hacemos, seria raro, tal vez cambiar algo de persistence
      return;
    }
    if (discardedThisRound.includes(secretCard)) {
      await gameRoomService.setRoomPhase(this.code, GamePhase.GameEnded);
      this.broadcast(WSEvents.GAME_ENDED, { result: 'loss', secretCardId: secretCard });
      return;
    }

    setTimeout(() => {
      this.startNextRound();
    }, 5000);
  }

  async startNextRound(){
    const currentHints = await gameRoomService.getHintsCount(this.code);

    if (!currentHints){
      // TODO que pingo hacemos aca?
      return;
    }

    if (currentHints >= 5) {
      // Game ended
      await gameRoomService.setRoomPhase(this.code, GamePhase.GameEnded);
      this.checkVictory();
    } else {
      await gameRoomService.setRoomPhase(this.code, GamePhase.WaitingForHint);
      this.broadcast(WSEvents.NEXT_ROUND_STARTED, { round: currentHints + 1});
    }
  }

  async checkVictory() {
    const [discardedCards, secretCard] = await Promise.all([
      gameRoomService.getDiscardedCards(this.code),
      gameRoomService.getSecretCardId(this.code)
    ]);

    if (!secretCard){
      return;
    }

    const isVictory = this.isVictory(discardedCards, secretCard);

    if (isVictory) {
      this.broadcast(WSEvents.GAME_ENDED, {result: 'win', secretCardId: secretCard})
    } else {
      this.broadcast(WSEvents.GAME_ENDED, {result: 'loss', secretCardId: secretCard})
    }
  }

  isVictory(discardedCards: string[], secretCard: string): boolean {
    if (discardedCards.includes(secretCard)) {
      // Loss
      return false;
    } else if (discardedCards.length === TOTAL_CARD_AMOUNT - 1) {
      // Win
      return true;
    }
    // More than one card left, loss
    return false
      
  }

  
}
