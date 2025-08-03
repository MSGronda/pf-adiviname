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
  private timerInterval: NodeJS.Timeout | null = null;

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
    if (this.sockets.size === 0) {
      this.clearTimerInterval();
    }
  }

  broadcast(event: string, data: object, exceptSocket?: Socket) {
    console.log(`📡 Broadcasting event "${event}" to ${this.sockets.size} sockets`);
    for (const socket of this.sockets.values()) {
      if (socket !== exceptSocket) {
        console.log(`  -> Sending to socket ${socket.id}`);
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
    console.log('📊 Building getInGameState with:');
    console.log('  - gameMasterNickname:', gameMasterNickname);
    console.log('  - gameMasterSocket exists:', !!this.gameMasterSocket);
    console.log('  - gameMasterSocket.id:', this.gameMasterSocket?.id);
    console.log('  - deck exists:', !!deck);
    console.log('  - deck.id:', deck?.id);
    
    // Transform cards from strings to objects with id and text
    const transformedCards = deck.cards.map((cardText: string, index: number) => ({
      id: `card-${index}`,
      text: cardText,
      voteCount: 0,
      voters: null,
      isDiscarded: false,
    }));
    
    const state = {
      roomState: RoomState.InGame, // Incluir el estado de la sala
      gameMaster: {
        nickname: gameMasterNickname, // TODO: change to obtain gameMasterNickname from redis? to handle reconnect?
        socketId: this.gameMasterSocket?.id,
        isAdmin: this.gameMasterSocket ? this.isAdmin(this.gameMasterSocket) : false
      },
      deck: {
        id: deck.id,
        title: deck.title,
        theme: deck.theme,
        cards: transformedCards,
        hints: deck.hints,
      }
    };
    
    console.log('📊 Built state:', JSON.stringify(state, null, 2));
    return state;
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

    // Transform cards from strings to objects with id and text
    const transformedCards = deck.cards.map((cardText: string, index: number) => ({
      id: `card-${index}`,
      text: cardText,
      voteCount: 0,
      voters: null,
      isDiscarded: discardedCards.includes(`card-${index}`),
    }));

    // Calculate current round based on hints count
    const currentHints = await gameRoomService.getHintsCount(this.code);
    const currentRound = (currentHints || 0) + 1;
    
    const basePayload = {
      phase,
      roomState: RoomState.InGame, // Add roomState to indicate we're in game
      round: currentRound, // Add current round
      deck: {
        ...deck,
        cards: transformedCards,
      },
      discardedCards,
      selectedHints,
    };
    
    console.log('🔄 sendReconnectionData: Sending GAME_STATE with roomState:', RoomState.InGame);
    console.log('🔄 sendReconnectionData: Base payload:', basePayload);

    // Get the current hint (last selected hint)
    const selectedHint = selectedHints.length > 0 ? selectedHints[selectedHints.length - 1] : null;
    console.log('🔄 sendReconnectionData: Current hint:', selectedHint);
    console.log('🔄 sendReconnectionData: All selected hints:', selectedHints);

    switch (phase) {
      case GamePhase.WaitingForHint:
        socket.emit(WSEvents.GAME_STATE, basePayload);
        break;

      case GamePhase.HintSelected:
      case GamePhase.DiscussionTime:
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
          selectedHint,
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
    console.log('🎮 Starting game for room:', this.code);
    
    // Set game as started (so no new players can join)
    await gameRoomService.setRoomState(this.code, RoomState.InGame);
    await gameRoomService.initializeGameFlow(this.code);  // Sets phase to waiting for hint and initialized fields

    // Generate secret card id
    const secretCardId = await gameRoomService.generateSecretCardId(this.code);
    console.log('🎯 Generated secret card ID:', secretCardId);

    // Select game master
    const gameMasterUsername = await gameRoomService.selectGameMaster(this.code);
    console.log('👑 Selected game master:', gameMasterUsername);
    if (!gameMasterUsername) {
      // TODO: Que pingo hacemos aca
      console.error('❌ No game master found');
      return;
    }
    
    // Get game master socket BEFORE broadcasting
    this.gameMasterSocket = await this.getGameMasterSocket(gameMasterUsername);
    console.log('🔌 Game master socket found:', !!this.gameMasterSocket, 'Socket ID:', this.gameMasterSocket?.id);

    // Get deck cards and hints
    const deckId = await gameRoomService.getDeckId(this.code);
    console.log('🃏 Deck ID retrieved:', deckId);
    if (!deckId){
      console.error('❌ No deck ID found for room');
      return;
    }
    const deck = await DeckService.getDeck(deckId)
    console.log('📚 Deck retrieved:', !!deck, 'Title:', deck?.title);

    // Send game data to all players
    const gameStartedData = this.getInGameState(gameMasterUsername, deck);
    console.log('🚀 Broadcasting GAME_STARTED with data:', JSON.stringify(gameStartedData, null, 2));
    this.broadcast( WSEvents.GAME_STARTED, gameStartedData);

    // Send secret card to game master
    console.log('🃏 Sending SECRET_CARD to game master:', this.gameMasterSocket?.id);
    console.log('🃏 Game master socket exists:', !!this.gameMasterSocket);
    console.log('🃏 Secret card ID being sent:', secretCardId);
    if (this.gameMasterSocket) {
      console.log('🃏 About to emit SECRET_CARD event');
      const secretCardName = this.getSecretCardName(secretCardId, deck);
      this.gameMasterSocket.emit(WSEvents.SECRET_CARD, {
        secretCardId: secretCardId,
        secretCardName: secretCardName
      });
      console.log('🃏 SECRET_CARD event emitted successfully');
    } else {
      console.log('🃏 ERROR: No game master socket found!');
    }
  }

  private getSecretCardName(secretCardId: string, deck: Deck): string {
    if (!secretCardId || !deck?.cards) return secretCardId;
    
    // Extract letter and number from secretCardId (C4 -> C=3, 4=4)
    const letter = secretCardId.charAt(0);
    const number = parseInt(secretCardId.slice(1));
    
    // Convert letter to column index (A=0, B=1, C=2, D=3)
    const columnIndex = letter.charCodeAt(0) - 'A'.charCodeAt(0);
    
    // Calculate card index: (row - 1) * 4 + column
    // Assuming 4x4 grid: A1=0, A2=4, A3=8, A4=12, B1=1, B2=5, etc.
    const cardIndex = (number - 1) * 4 + columnIndex;
    
    console.log(`Converting secretCardId: ${secretCardId} -> letter: ${letter}, number: ${number}, columnIndex: ${columnIndex}, cardIndex: ${cardIndex}`);
    
    if (cardIndex >= 0 && cardIndex < deck.cards.length) {
      const cardName = deck.cards[cardIndex];
      console.log(`Found card: ${cardName}`);
      return cardName;
    }
    
    console.log(`Card index out of bounds, returning raw ID: ${secretCardId}`);
    return secretCardId; // fallback to showing the raw ID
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

  async startDiscussionPhase() {
    console.log('🕐 Starting discussion phase with timer...');
    // set phase to discussion
    await gameRoomService.setRoomPhase(this.code, GamePhase.DiscussionTime);
    
    // Start countdown timer
    let timeLeft = 30;
    console.log('🕐 Broadcasting initial DISCUSSION_TIME:', timeLeft);
    this.broadcast(WSEvents.DISCUSSION_TIME, {timeLeft});

    this.timerInterval = setInterval(() => {
      timeLeft--;
      console.log('🕐 Broadcasting DISCUSSION_TIME update:', timeLeft);
      this.broadcast(WSEvents.DISCUSSION_TIME, {timeLeft});
      
      if (timeLeft <= 0) {
        console.log('🕐 Discussion timer finished, starting voting phase');
        this.clearTimerInterval();
        this.startVotingPhase();
      }
    }, 1000);
  }

  private async sendVotingGameState() {
    const deckId = await gameRoomService.getDeckId(this.code);
    if (!deckId) {
      console.error('❌ No deck ID found for room');
      return;
    }
    const deck = await DeckService.getDeck(deckId);
    if (!deck) {
      console.error('❌ No deck found for deck ID:', deckId);
      return;
    }
    const discardedCards = await gameRoomService.getDiscardedCards(this.code);
    const selectedHints = await gameRoomService.getHints(this.code);
    const allVotes = await gameRoomService.getAllVotes(this.code);

    // Get the current hint (last selected hint)
    const selectedHint = selectedHints.length > 0 ? selectedHints[selectedHints.length - 1] : null;

    // Transform cards with vote counts
    const transformedCards = deck.cards.map((cardText: string, index: number) => {
      const cardId = `card-${index}`;
      const voteCount = Object.values(allVotes).reduce((count, playerVotes) => {
        return count + (playerVotes.includes(cardId) ? 1 : 0);
      }, 0);
      
      const voters = Object.entries(allVotes)
        .filter(([_, playerVotes]) => playerVotes.includes(cardId))
        .map(([nickname]) => nickname);
      
      return {
        id: cardId,
        text: cardText,
        voteCount,
        voters,
        isDiscarded: discardedCards.includes(cardId),
      };
    });

    // Send game state with votes to all players
    for (const [socketId, socket] of this.sockets) {
      const sessionId = socket.data.sessionId;
      if (!sessionId) continue;
      
      const session = await gameRoomService.getSession(sessionId);
      const nickname = session?.nickname;
      if (!nickname) continue;
      
      const yourVotes = allVotes[nickname] || null;
      
      socket.emit(WSEvents.GAME_STATE, {
        phase: GamePhase.VotingTime,
        deck: {
          ...deck,
          cards: transformedCards,
        },
        discardedCards,
        selectedHints,
        selectedHint,
        votes: allVotes,
        yourVotes,
      });
    }
  }

  async startVotingPhase() {
    console.log('🕐 Starting voting phase with timer...');
    // Clear all votes
    await gameRoomService.clearVotes(this.code)

    // set phase to voting
    await gameRoomService.setRoomPhase(this.code, GamePhase.VotingTime)
    
    // Get current game data with votes
    await this.sendVotingGameState();
    
    // Start countdown timer
    let timeLeft = 30;
    console.log('🕐 Broadcasting initial VOTING_TIME:', timeLeft);
    this.broadcast(WSEvents.VOTING_TIME, {timeLeft});

    this.timerInterval = setInterval(async () => {
      timeLeft--;
      console.log('🕐 Broadcasting VOTING_TIME update:', timeLeft);
      
      // Only send the timer update, not the full game state
      this.broadcast(WSEvents.VOTING_TIME, {timeLeft});
      
      if (timeLeft <= 0) {
        console.log('🕐 Voting timer finished, ending voting phase');
        this.clearTimerInterval();
        this.endVotingPhase();
      }
    }, 1000);
  }

  private clearTimerInterval() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  async endVotingPhase() {
    this.clearTimerInterval();
    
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
