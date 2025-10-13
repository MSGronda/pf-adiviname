import { Socket, Server as SocketIOServer } from 'socket.io';
import logger from '../logger/logger';
import { Deck } from '../models/cards';
import { GamePhase, RoomState } from '../models/game_room';
import { DeckService } from '../services/deck_service';
import { gameRoomService } from '../services/game_room_service';
import { WSEvents } from './wsEvents';

const TOTAL_CARD_AMOUNT = 16;

export class Room {
    code: string;
    private io: SocketIOServer;
    private timerInterval: NodeJS.Timeout | null = null;

    // used for incompatible player state (no GM or only 1 player)
    private reconnectionTimeout: NodeJS.Timeout | null = null;

    private gameMasterSocketId: string | null = null;
    private logger = logger.child({ label: this.constructor.name });

    constructor(io: SocketIOServer, code: string) {
        this.io = io;
        this.code = code;
    }

    addPlayer(socket: Socket, _isAdmin: boolean) {
        socket.join(this.code);
    }

    // Add method to update game master socket
    async updateGameMasterSocket(socket: Socket) {
        this.gameMasterSocketId = socket.id;
    }

    updateAdminSocket(_socket: Socket) {
        // No-op; admin is resolved via Redis
    }

    async isAdmin(socket: Socket): Promise<boolean> {
        const sessionId = socket.data.sessionId;
        if (!sessionId) {
            return false;
        }
        const session = await gameRoomService.getSession(sessionId);
        if (!session) {
            return false;
        }
        try {
            const roomInfo = await gameRoomService.getRoom(this.code);
            return roomInfo.metaInfo.admin === session.nickname;
        } catch {
            return false;
        }
    }

    async isGameMaster(socket: Socket): Promise<boolean> {
        const sessionId = socket.data.sessionId;
        if (!sessionId) {
            return false;
        }
        const session = await gameRoomService.getSession(sessionId);
        if (!session) {
            return false;
        }
        const currentGameMaster = await gameRoomService.getCurrentGameMaster(this.code);
        return currentGameMaster === session.nickname;
    }

    removePlayer(socket: Socket) {
        socket.leave(this.code);
    }

    broadcast(event: string, data: object, exceptSocket?: Socket) {
        if (exceptSocket) {
            this.io.to(this.code).except(exceptSocket.id).emit(event, data);
        } else {
            this.io.to(this.code).emit(event, data);
        }
    }

    async getLobbyState() {
        const sockets = await this.io.in(this.code).fetchSockets();
        const playerStates = await Promise.all(
            sockets.map(async socket => {
                const sessionId = socket.data.sessionId;
                let nickname = 'Unknown';
                let isAdmin = false;
                if (sessionId) {
                    const session = await gameRoomService.getSession(sessionId);
                    if (session?.nickname) {
                        nickname = session.nickname;
                    }
                    if (session?.roomCode === this.code) {
                        try {
                            const roomInfo = await gameRoomService.getRoom(this.code);
                            isAdmin = roomInfo.metaInfo.admin === session.nickname;
                        } catch {
                            /* empty */
                        }
                    }
                }
                return {
                    socketId: socket.id,
                    nickname,
                    isAdmin,
                };
            })
        );

        const deckId = await gameRoomService.getDeckId(this.code);
        const deck = deckId ? await DeckService.getDeckFromRedis(deckId) : null;
        
        return {
            players: playerStates,
            deck: deck
        };
    }

    getInGameState(gameMasterNickname: string, deck: Deck, gameMasterSocketId?: string | null) {
        this.logger.debug('Building getInGameState', {
            gameMasterNickname,
            gameMasterSocketIdExists: !!this.gameMasterSocketId,
            gameMasterSocketId: this.gameMasterSocketId,
            deckExists: !!deck,
            deckId: deck?.id,
            roomCode: this.code,
        });

        // Transform cards from strings to objects with id and text
        const transformedCards = deck.cards.map((cardText: string, index: number) => ({
            id: index.toString(),
            text: cardText,
            voteCount: 0,
            voters: null,
            isDiscarded: false,
        }));

        const state = {
            roomState: RoomState.InGame, // Incluir el estado de la sala
            gameMaster: {
                nickname: gameMasterNickname, // TODO: change to obtain gameMasterNickname from redis? to handle reconnect?
                socketId: gameMasterSocketId || this.gameMasterSocketId || null,
                isAdmin: false,
            },
            deck: {
                id: deck.id,
                title: deck.title,
                theme: deck.theme,
                cards: transformedCards,
                hints: deck.hints,
            },
        };

        this.logger.debug('Built state', { state, roomCode: this.code });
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
        if (deckId === null) {
            return;
        }
        // Get deck from Redis (active room deck)
        const deck = await DeckService.getDeckFromRedis(deckId);
        if (!deck) {
            this.logger.error('Deck not found in Redis for active room', { deckId, roomCode: this.code });
            return;
        }
        const discardedCards = await gameRoomService.getDiscardedCards(this.code);
        const selectedHints = await gameRoomService.getHints(this.code);

        // Transform cards from strings to objects with id and text
        const transformedCards = deck.cards.map((cardText: string, index: number) => ({
            id: index.toString(),
            text: cardText,
            voteCount: 0,
            voters: null,
            isDiscarded: discardedCards.includes(index.toString()),
        }));

        // Calculate current round based on hints count
        const currentHints = await gameRoomService.getHintsCount(this.code);
        const currentRound = (currentHints || 0) + 1;

        // Get current game master information
        const gameMasterNickname = await gameRoomService.getCurrentGameMaster(this.code);

        // Use per-room shuffled hints if available
        const shuffledHints = await gameRoomService.getShuffledHints(this.code);
        const deckWithShuffledHints = {
            ...deck,
            hints: shuffledHints && shuffledHints.length > 0 ? shuffledHints : deck.hints,
        } as Deck;

        const basePayload = {
            phase,
            roomState: RoomState.InGame, // Add roomState to indicate we're in game
            round: currentRound, // Add current round
            deck: {
                ...deckWithShuffledHints,
                cards: transformedCards,
            },
            discardedCards,
            selectedHints,
            gameMaster: gameMasterNickname
                ? {
                    nickname: gameMasterNickname,
                    socketId: await this.getGameMasterSocketId(gameMasterNickname),
                    isAdmin: false,
                }
                : null,
            nickname: nickname,
        };

        this.logger.debug('sendReconnectionData: Sending GAME_STATE with roomState', {
            roomState: RoomState.InGame,
            roomCode: this.code,
        });
        this.logger.debug('sendReconnectionData: Base payload', {
            basePayload,
            roomCode: this.code,
        });

        // Get the current hint (last selected hint)
        const selectedHint =
            selectedHints.length > 0 ? selectedHints[selectedHints.length - 1] : null;
        this.logger.debug('sendReconnectionData: Current hint', {
            selectedHint,
            roomCode: this.code,
        });
        this.logger.debug('sendReconnectionData: All selected hints', {
            selectedHints,
            roomCode: this.code,
        });

        // send game master the secret card regardless of phase
        if (await this.isGameMaster(socket)) {
            // Send secret card information to reconnecting game master
            const secretCardId = await gameRoomService.getSecretCardId(this.code);
            if (secretCardId) {
                const secretCardName = this.getSecretCardName(secretCardId, deck);
                socket.emit(WSEvents.SECRET_CARD, {
                    secretCardId: secretCardId,
                    secretCardName: secretCardName,
                });
            }
        }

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

            case GamePhase.VotingTime: {
                const allVotes = await gameRoomService.getAllVotes(this.code);
                const yourVotes = Array.isArray(allVotes[nickname]) ? allVotes[nickname] : [];
                socket.emit(WSEvents.GAME_STATE, {
                    ...basePayload,
                    selectedHint,
                    votes: allVotes,
                    yourVotes,
                    // quorum: await gameRoomService.getQuorum(this.code),
                });
                break;
            }

            case GamePhase.RoundResults:
                // Do we need something like this?
                // const discardedThisRound = await gameRoomService.getLastRoundDiscards(this.code);
                // socket.emit(WSEvents.GAME_STATE, {
                //   ...basePayload,
                //   discardedThisRound,
                // });
                socket.emit(WSEvents.GAME_STATE, basePayload);
                break;

            case GamePhase.GameEnded: {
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
                    result,
                });
                break;
            }
        }
    }

    async getPlayerCount() {
        const sockets = await this.io.in(this.code).fetchSockets();
        return sockets.length;
    }

    async isEmpty() {
        return await this.getPlayerCount() === 0;
    }

    async startGame() {
        this.logger.info('Starting game for room', { roomCode: this.code });

        // Set game as started (so no new players can join)
        await gameRoomService.setRoomState(this.code, RoomState.InGame);
        await gameRoomService.initializeGameFlow(this.code); // Sets phase to waiting for hint and initialized fields

        // Generate secret card id
        const secretCardId = await gameRoomService.generateSecretCardId(this.code);
        this.logger.info('Generated secret card ID', { secretCardId, roomCode: this.code });

        // Select game master
        const gameMasterUsername = await gameRoomService.selectGameMaster(this.code);
        this.logger.info('Selected game master', { gameMasterUsername, roomCode: this.code });
        if (!gameMasterUsername) {
            // TODO: Que pingo hacemos aca
            this.logger.error('No game master found', { roomCode: this.code });
            return;
        }

        // Get game master socket id BEFORE broadcasting (cross-instance)
        const gameMasterSocketId = await this.getGameMasterSocketId(gameMasterUsername);
        this.gameMasterSocketId = gameMasterSocketId || null;
        this.logger.debug('Game master socket found', {
            gameMasterSocketId,
            roomCode: this.code,
        });

        // Get deck cards and hints
        const deckId = await gameRoomService.getDeckId(this.code);
        this.logger.debug('Deck ID retrieved', { deckId, roomCode: this.code });
        if (!deckId) {
            this.logger.error('No deck ID found for room', { roomCode: this.code });
            return;
        }
        // Get deck from Redis (active room deck)
        const deck = await DeckService.getDeckFromRedis(deckId);
        if (!deck) {
            this.logger.error('Deck not found in Redis for active room', { deckId, roomCode: this.code });
            return;
        }
        this.logger.debug('Deck retrieved', {
            deckExists: !!deck,
            deckTitle: deck?.title,
            roomCode: this.code,
        });

        // Shuffle hints per game and persist order in Redis
        const shuffledHints = [...deck.hints];
        for (let i = shuffledHints.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const temp = shuffledHints[i];
            shuffledHints[i] = shuffledHints[j];
            shuffledHints[j] = temp;
        }
        await gameRoomService.setShuffledHints(this.code, shuffledHints);

        const deckForGame = { ...deck, hints: shuffledHints } as Deck;

        // Send game data to all players
        const gameStartedData = this.getInGameState(
            gameMasterUsername,
            deckForGame,
            gameMasterSocketId
        );
        this.logger.debug('Broadcasting GAME_STARTED with data', {
            gameStartedData,
            roomCode: this.code,
        });
        this.broadcast(WSEvents.GAME_STARTED, gameStartedData);

        // Send secret card to game master
        this.logger.debug('Sending SECRET_CARD to game master', {
            gameMasterSocketId,
            roomCode: this.code,
        });
        this.logger.debug('Game master socket exists', {
            gameMasterSocketIdExists: !!gameMasterSocketId,
            roomCode: this.code,
        });
        this.logger.debug('Secret card ID being sent', {
            secretCardId,
            roomCode: this.code,
        });
        if (gameMasterSocketId) {
            this.logger.debug('About to emit SECRET_CARD event', { roomCode: this.code });
            const secretCardName = this.getSecretCardName(secretCardId, deck);
            this.io.to(gameMasterSocketId).emit(WSEvents.SECRET_CARD, {
                secretCardId: secretCardId,
                secretCardName: secretCardName,
            });
            this.logger.debug('SECRET_CARD event emitted successfully', { roomCode: this.code });
        } else {
            this.logger.error('No game master socket found', { roomCode: this.code });
        }
    }

    private getSecretCardName(secretCardId: string, deck: Deck): string {
        if (!secretCardId || !deck?.cards) {
            return secretCardId;
        }

        const cardIndex = parseInt(secretCardId);

        if (cardIndex >= 0 && cardIndex < deck.cards.length) {
            const cardName = deck.cards[cardIndex];
            this.logger.debug('Found card', { cardName, secretCardId, roomCode: this.code });
            return cardName;
        }

        this.logger.warn('Card index out of bounds, returning raw ID', {
            secretCardId,
            roomCode: this.code,
        });
        return secretCardId; // fallback to showing the raw ID
    }

    async getGameMasterSocketId(gameMasterNickname: string): Promise<string | null> {
        const sockets = await this.io.in(this.code).fetchSockets();
        for (const socket of sockets) {
            const sessionId = socket.data.sessionId;
            if (!sessionId) {
                continue;
            }
            const session = await gameRoomService.getSession(sessionId);
            if (session?.nickname === gameMasterNickname) {
                return socket.id;
            }
        }
        return null;
    }

    async startDiscussionPhase() {
        this.logger.info('Starting discussion phase with timer', { roomCode: this.code });
        // set phase to discussion
        await gameRoomService.setRoomPhase(this.code, GamePhase.DiscussionTime);

        // Start countdown timer
        let timeLeft = 30;
        this.logger.debug('Broadcasting initial DISCUSSION_TIME', {
            timeLeft,
            roomCode: this.code,
        });
        this.broadcast(WSEvents.DISCUSSION_TIME, { timeLeft });

        this.timerInterval = setInterval(() => {
            timeLeft--;

            this.logger.debug('Broadcasting DISCUSSION_TIME update', {
                timeLeft,
                roomCode: this.code,
            });
            this.broadcast(WSEvents.DISCUSSION_TIME, { timeLeft });

            if (timeLeft <= 0) {
                this.logger.info('Discussion timer finished, starting voting phase', {
                    roomCode: this.code,
                });
                this.clearTimerInterval();
                this.startVotingPhase();
            }
        }, 1000);
    }

    async startVotingPhase() {
        this.logger.info('Starting voting phase with timer', { roomCode: this.code });
        // Clear all votes
        await gameRoomService.clearVotes(this.code);

        // set phase to voting
        await gameRoomService.setRoomPhase(this.code, GamePhase.VotingTime);

        // Start countdown timer
        let timeLeft = 30;
        this.logger.debug('Broadcasting initial VOTING_TIME', { timeLeft, roomCode: this.code });
        this.broadcast(WSEvents.VOTING_TIME, { timeLeft });

        this.timerInterval = setInterval(async () => {
            timeLeft--;
            this.logger.debug('Broadcasting VOTING_TIME update', { timeLeft, roomCode: this.code });

            // Only send the timer update, not the full game state
            this.broadcast(WSEvents.VOTING_TIME, { timeLeft });

            if (timeLeft <= 0) {
                this.logger.info('Voting timer finished, ending voting phase', {
                    roomCode: this.code,
                });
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
        this.broadcast(WSEvents.VOTING_ENDED, {});

        // get all votes
        const votesMap = await gameRoomService.getAllVotes(this.code);

        // TODO: check that votes are from current players or assume they are?
        const players = await gameRoomService.getGameRoomPlayers(this.code);
        const votingUserCount = players.length - 1; // Game master doesn't vote

        // Tally votes
        const voteCounts: Record<string, number> = {};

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

        if (discardedThisRound.length > 0) {
            await gameRoomService.addDiscardedCards(this.code, discardedThisRound);
        }

        // Increase round idx in redis
        await gameRoomService.increaseHintIndex(this.code);

        // Broadcast results
        const results = {
            discarded: discardedThisRound,
            totalVotes: voteCounts,
            quorum,
        };

        this.broadcast(WSEvents.DISCARDED_CARDS, results);

        // Check game end conditions
        const gameEnded = await this.checkGameEndConditions();

        if (!gameEnded) {
            // If game didn't end, proceed to next round after delay
            setTimeout(() => {
                this.startNextRound();
            }, 5000);
        }
    }

    private async checkGameEndConditions(): Promise<boolean> {
        const [discardedCards, secretCard, deckId] = await Promise.all([
            gameRoomService.getDiscardedCards(this.code),
            gameRoomService.getSecretCardId(this.code),
            gameRoomService.getDeckId(this.code),
        ]);

        if (!secretCard) {
            this.logger.error('No secret card found, this should not happen', {
                roomCode: this.code,
            });
            return false;
        }

        // Get deck information
        let deck = null;
        if (deckId) {
            const rawDeck = await DeckService.getDeckFromRedis(deckId);
            if (rawDeck) {
                // Transform cards from strings to objects with id and text
                const transformedCards = rawDeck.cards.map((cardText: string, index: number) => ({
                    id: index.toString(),
                    text: cardText,
                    voteCount: 0,
                    voters: null,
                    isDiscarded: discardedCards.includes(index.toString()),
                }));

                deck = {
                    ...rawDeck,
                    cards: transformedCards,
                };
            }
        }

        // Check if secret card was discarded (loss)
        if (discardedCards.includes(secretCard)) {
            await gameRoomService.setRoomPhase(this.code, GamePhase.GameEnded);
            this.logger.info('Broadcasting GAME_ENDED (LOSS - secret discarded)', {
                result: 'loss',
                secretCardId: secretCard,
                deck: deck
                    ? { id: deck.id, title: deck.title, cardsCount: deck.cards.length }
                    : null,
                discardedCards,
                roomCode: this.code,
            });
            this.broadcast(WSEvents.GAME_ENDED, {
                result: 'loss',
                secretCardId: secretCard,
                deck,
                discardedCards,
            });
            return true;
        }

        // Check if only one card remains (win) y no fue descartada la secreta
        else if (
            discardedCards.length === TOTAL_CARD_AMOUNT - 1 &&
            !discardedCards.includes(secretCard)
        ) {
            await gameRoomService.setRoomPhase(this.code, GamePhase.GameEnded);
            this.logger.info('Broadcasting GAME_ENDED (WIN)', {
                result: 'win',
                secretCardId: secretCard,
                deck: deck
                    ? { id: deck.id, title: deck.title, cardsCount: deck.cards.length }
                    : null,
                discardedCards,
                roomCode: this.code,
            });
            this.broadcast(WSEvents.GAME_ENDED, {
                result: 'win',
                secretCardId: secretCard,
                deck,
                discardedCards,
            });
            return true;
        }

        // quedo mas de una carta - continuar juego
        else {
            this.logger.info('Game continues - more than one card left', {
                secretCardId: secretCard,
                discardedCardsCount: discardedCards.length,
                remainingCards: TOTAL_CARD_AMOUNT - discardedCards.length,
                roomCode: this.code,
            });
            return false; // Juego continúa
        }
    }

    async startNextRound() {
        const currentHints = await gameRoomService.getHintsCount(this.code);

        if (!currentHints) {
            this.logger.error('No hints count found, this should not happen', {
                roomCode: this.code,
            });
            return;
        }

        if (currentHints >= 5) {
            // Game ended after 5 rounds, check final victory condition
            // TODO: I think it is a loss, only case it could reach here is if there is more than 1 card left
            await gameRoomService.setRoomPhase(this.code, GamePhase.GameEnded);
            this.checkVictory();
        } else {
            await gameRoomService.setRoomPhase(this.code, GamePhase.WaitingForHint);
            this.broadcast(WSEvents.NEXT_ROUND_STARTED, { round: currentHints + 1 });
        }
    }

    async checkVictory() {
        const [discardedCards, secretCard, deckId] = await Promise.all([
            gameRoomService.getDiscardedCards(this.code),
            gameRoomService.getSecretCardId(this.code),
            gameRoomService.getDeckId(this.code),
        ]);

        if (!secretCard) {
            this.logger.error('No secret card found in checkVictory, this should not happen', {
                roomCode: this.code,
            });
            return;
        }

        // Get deck information
        let deck = null;
        if (deckId) {
            const rawDeck = await DeckService.getDeckFromRedis(deckId);
            if (rawDeck) {
                // Transform cards from strings to objects with id and text
                const transformedCards = rawDeck.cards.map((cardText: string, index: number) => ({
                    id: index.toString(),
                    text: cardText,
                    voteCount: 0,
                    voters: null,
                    isDiscarded: discardedCards.includes(index.toString()),
                }));

                deck = {
                    ...rawDeck,
                    cards: transformedCards,
                };
            }
        }

        const isVictory = this.isVictory(discardedCards, secretCard);
        const result = isVictory ? 'win' : 'loss';

        this.logger.info('Broadcasting GAME_ENDED (checkVictory)', {
            result,
            secretCardId: secretCard,
            deck: deck ? { id: deck.id, title: deck.title, cardsCount: deck.cards.length } : null,
            discardedCards,
            roomCode: this.code,
        });
        this.broadcast(WSEvents.GAME_ENDED, {
            result,
            secretCardId: secretCard,
            deck,
            discardedCards,
        });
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
        return false;
    }

    async startNewGame() {
        this.gameMasterSocketId = null;
        this.clearTimerInterval();

        this.broadcast(WSEvents.NEW_GAME_STARTED, {});
        this.broadcast(WSEvents.LOBBY_STATE, await this.getLobbyState());
    }

    async startReconnectionTimer(reason: string) {

        const active = await gameRoomService.getAttemptingReconnect(this.code);

        if (active) {
            this.logger.info('Already in reconnection timer, ignoring additional request', { roomCode: this.code });
            return;
        }

        await gameRoomService.setAttemptingReconnect(this.code, true);

        // Broadcast reconnectin attempt event
        let timeLeft = 20;
        this.broadcast(WSEvents.ATTEMPTING_RECONNECT, { timeLeft, reason });

        this.reconnectionTimeout = setInterval(async () => {
            timeLeft--;

            this.broadcast(WSEvents.ATTEMPTING_RECONNECT, { timeLeft, reason });

            if (timeLeft <= 0) {
                this.logger.info('Pause timeout reached, ending game', { roomCode: this.code });
                if (this.reconnectionTimeout) {
                    clearInterval(this.reconnectionTimeout);
                    this.reconnectionTimeout = null;
                }
                this.clearTimerInterval();
                this.endGameDoToInactivity();
            }

        }, 1000);
    }

    async endReconnectionTimer() {
        this.logger.info('Resuming game', { roomCode: this.code });

        if (this.reconnectionTimeout) {
            clearInterval(this.reconnectionTimeout);
            this.reconnectionTimeout = null;
        }

        await gameRoomService.setAttemptingReconnect(this.code, false);

        // Broadcast resume event
        this.broadcast(WSEvents.RECONNECT_SUCCESS, {});
    }

    async endGameDoToInactivity() {
        await gameRoomService.setRoomPhase(this.code, GamePhase.GameEnded);

        const [discardedCards, secretCard, deckId] = await Promise.all([
            gameRoomService.getDiscardedCards(this.code),
            gameRoomService.getSecretCardId(this.code),
            gameRoomService.getDeckId(this.code),
        ]);

        if (!secretCard) {
            this.logger.error('No secret card found in checkVictory, this should not happen', {
                roomCode: this.code,
            });
            return;
        }

        // Get deck information
        let deck = null;
        if (deckId) {
            const rawDeck = await DeckService.getDeckFromRedis(deckId);
            if (rawDeck) {
                // Transform cards from strings to objects with id and text
                const transformedCards = rawDeck.cards.map((cardText: string, index: number) => ({
                    id: index.toString(),
                    text: cardText,
                    voteCount: 0,
                    voters: null,
                    isDiscarded: discardedCards.includes(index.toString()),
                }));

                deck = {
                    ...rawDeck,
                    cards: transformedCards,
                };
            }
        }

        const result = 'inconclusive';

        this.logger.info('Broadcasting GAME_ENDED (checkVictory)', {
            result,
            secretCardId: secretCard,
            deck: deck ? { id: deck.id, title: deck.title, cardsCount: deck.cards.length } : null,
            discardedCards,
            roomCode: this.code,
        });
        this.broadcast(WSEvents.GAME_ENDED, {
            result,
            secretCardId: secretCard,
            deck,
            discardedCards,
        });
    }

    async isGameMasterConnected(): Promise<boolean> {
        if (!this.gameMasterSocketId) return false;

        const sockets = await this.io.in(this.code).fetchSockets();
        return sockets.some(s => s.id === this.gameMasterSocketId);
    }


    async startAdminLobbyReconnectionTimer() {
        const active = await gameRoomService.getAttemptingReconnect(this.code);
        if (active) {
            this.logger.info('Already in reconnection timer, ignoring additional request', { roomCode: this.code });
            return;
        }

        await gameRoomService.setAttemptingReconnect(this.code, true);

        let timeLeft = 20;
        const reason = 'El admin se ha desconectado en el lobby';
        this.broadcast(WSEvents.ATTEMPTING_RECONNECT, { timeLeft, reason });

        this.reconnectionTimeout = setInterval(async () => {
            timeLeft--;

            this.broadcast(WSEvents.ATTEMPTING_RECONNECT, { timeLeft, reason });

            if (timeLeft <= 0) {
                this.logger.info('Admin did not reconnect in time, closing room', { roomCode: this.code });

                if (this.reconnectionTimeout) {
                    clearInterval(this.reconnectionTimeout);
                    this.reconnectionTimeout = null;
                }
                this.clearTimerInterval();
                await gameRoomService.setAttemptingReconnect(this.code, false);

                // Broadcast + disconnect all sockets (cleanup handled by handleDisconnect)
                this.broadcast(WSEvents.ROOM_CLOSED, {
                    message: 'El admin ha abandonado la sala. La sala se cerrará.'
                });
                const sockets = await this.io.in(this.code).fetchSockets();
                for (const s of sockets) {
                    s.disconnect(true);
                }
            }
        }, 1000);
    }

    public clearTimerIntervals() {
        this.clearTimerInterval();
        if (this.reconnectionTimeout) {
            clearInterval(this.reconnectionTimeout);
            this.reconnectionTimeout = null;
        }
    }
}
