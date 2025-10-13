import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import Environment from '../environment/environment';
import { InvalidJoinGameTokenException } from '../exceptions/game_room_exceptions';
import logger from '../logger/logger';
import {
    GamePhase,
    GameRoom,
    GameRoomPlayer,
    JoinGameToken,
    RoomState,
    RoomVotes,
} from '../models/game_room';
import { gameRoomPersistence } from '../persistence/game_room_persistence';
import { DeckService } from './deck_service';

const JWT_SECRET = Environment.jwtSecret;
const JWT_EXPIRES_IN = '5m'; // or 300 seconds

export class GameRoomService {
    private logger = logger.child({ label: this.constructor.name });

    public async createRoom(
        username: string,
        deckId: number
    ): Promise<{ code: string; token: string }> {
        // Get the deck from PostgreSQL and store it in Redis for active use
        const deck = await DeckService.getDeck(deckId);
        await DeckService.storeDeckInRedis(deck);

        const code = await gameRoomPersistence.createRoom(username, deckId);

        const { token, sessionId } = this.createJoinGameToken(code, username, true);

        const data = { roomCode: code, nickname: username, isAdmin: true, used: false };
        await this.storeSession(sessionId, data);

        return { code, token };
    }

    public async getRoom(code: string): Promise<GameRoom> {
        return await gameRoomPersistence.getRoomInfo(code);
    }

    public async joinRoom(code: string, nickname: string): Promise<{ token: string }> {
        await gameRoomPersistence.joinRoom(code, nickname);

        // Creates the token for the ws connection, sessionId as nonce
        const { token, sessionId } = this.createJoinGameToken(code, nickname, false);

        const data = { roomCode: code, nickname, isAdmin: false, used: false };
        await this.storeSession(sessionId, data);

        return { token };
    }

    public async getGameRoomPlayers(roomCode: string): Promise<GameRoomPlayer[]> {
        return gameRoomPersistence.getGameRoomPlayers(roomCode);
    }

    private async storeSession(
        sessionId: string,
        data: { roomCode: string; nickname: string; isAdmin: boolean; used: boolean }
    ) {
        await gameRoomPersistence.storeSession(data.roomCode, sessionId, data);
    }

    public async getSession(sessionId: string) {
        const session = await gameRoomPersistence.getSession(sessionId);
        return session;
    }

    public async addPlayerToRoom(
        roomCode: string,
        nickname: string,
        isAdmin: boolean
    ): Promise<void> {
        await gameRoomPersistence.addPlayerToRoom(roomCode, nickname, isAdmin);
    }

    public async removePlayerFromRoom(roomCode: string, sessionId: string): Promise<void> {
        gameRoomPersistence.removePlayerFromRoom(roomCode, sessionId);
    }

    private createJoinGameToken(
        roomCode: string,
        nickname: string,
        isAdmin: boolean
    ): { token: string; sessionId: string } {
        const sessionId = uuidv4(); // nonce
        const payload: JoinGameToken = { roomCode, nickname, sessionId, isAdmin };

        const token = jwt.sign(payload, JWT_SECRET, {
            expiresIn: JWT_EXPIRES_IN,
        });

        this.logger.info(`Created new JoinGameToken [room=${roomCode}, nickname=${nickname}]`);
        return { token, sessionId };
    }

    public verifyJoinGameToken(token: string): JoinGameToken {
        try {
            return jwt.verify(token, JWT_SECRET) as JoinGameToken;
        } catch (error) {
            this.logger.error('Got error whilst verifying join-game token', {
                error: error instanceof Error ? error.message : String(error),
                stack: error instanceof Error ? error.stack : undefined,
            });
            throw new InvalidJoinGameTokenException();
        }
    }

    public async validateSession(sessionId: string): Promise<void> {
        await gameRoomPersistence.validateSession(sessionId);
    }

    public async deleteSession(roomCode: string, sessionId: string): Promise<void> {
        gameRoomPersistence.deleteSession(roomCode, sessionId);
    }

    public async getSocketBinding(sessionId: string): Promise<string | null> {
        const data = await gameRoomPersistence.getSocketBinding(sessionId);
        return data;
    }

    public async setSocketBinding(sessionId: string, socketId: string): Promise<void> {
        await gameRoomPersistence.setSocketBinding(sessionId, socketId);
    }

    public async clearSocketBinding(sessionId: string): Promise<void> {
        await gameRoomPersistence.clearSocketBinding(sessionId);
    }

    public async setRoomState(roomCode: string, state: string): Promise<void> {
        await gameRoomPersistence.setRoomState(roomCode, state);
    }

    public async getRoomState(roomCode: string): Promise<RoomState> {
        return gameRoomPersistence.getRoomState(roomCode);
    }

    public async initializeGameFlow(roomCode: string): Promise<void> {
        gameRoomPersistence.initializeGameFlow(roomCode);
    }

    public async getRoomPhase(roomCode: string): Promise<GamePhase | null> {
        return gameRoomPersistence.getRoomPhase(roomCode);
    }

    public async setRoomPhase(roomCode: string, phase: GamePhase): Promise<void> {
        gameRoomPersistence.setRoomPhase(roomCode, phase);
    }

    public async pushSelectedHint(roomCode: string, hint: string): Promise<number> {
        return gameRoomPersistence.pushSelectedHint(roomCode, hint);
    }

    public async increaseHintIndex(roomCode: string): Promise<void> {
        return gameRoomPersistence.increaseHintIndex(roomCode);
    }

    public async getHints(roomCode: string): Promise<string[]> {
        return gameRoomPersistence.getHints(roomCode);
    }

    public async getHintsCount(roomCode: string): Promise<number | null> {
        return gameRoomPersistence.getHintsCount(roomCode);
    }

    public async setShuffledHints(
        roomCode: string,
        hints: Array<{ hint1: string; hint2: string }>
    ): Promise<void> {
        return gameRoomPersistence.setShuffledHints(roomCode, hints);
    }

    public async getShuffledHints(
        roomCode: string
    ): Promise<Array<{ hint1: string; hint2: string }> | null> {
        return gameRoomPersistence.getShuffledHints(roomCode);
    }

    public async generateSecretCardId(roomCode: string): Promise<string> {
        return gameRoomPersistence.generateSecretCardId(roomCode);
    }

    public async getSecretCardId(roomCode: string): Promise<string | null> {
        return gameRoomPersistence.getSecretCardId(roomCode);
    }

    public async selectGameMaster(roomCode: string): Promise<string | null> {
        return gameRoomPersistence.selectGameMaster(roomCode);
    }

    public async getCurrentGameMaster(roomCode: string): Promise<string | null> {
        return gameRoomPersistence.getCurrentGameMaster(roomCode);
    }

    public async getDeckId(roomCode: string): Promise<number | null> {
        return await gameRoomPersistence.getDeckId(roomCode);
    }

    public async changeDeckId(roomCode: string, deckId: string): Promise<void> {
        // Remove previous non-default deck from Redis if present
        const previousDeckId = await this.getDeckId(roomCode);
        if (previousDeckId) {
            try {
                const wasDefault = await DeckService.isDefaultDeck(previousDeckId);
                if (!wasDefault) {
                    await DeckService.removeDeckFromRedis(previousDeckId);
                }
            } catch (error) {
                this.logger.warn('Failed to verify previous deck default status during deck change', {
                    roomCode,
                    previousDeckId,
                    error: error instanceof Error ? error.message : String(error),
                });
            }
        }

        // Persist new deck id in room meta
        await gameRoomPersistence.changeDeckId(roomCode, deckId);

        // Cache new deck in Redis for fast access during the room
        const newDeckNumericId = Number(deckId);
        const newDeck = await DeckService.getDeck(newDeckNumericId);
        await DeckService.storeDeckInRedis(newDeck);
    }

    public async voteCard(
        roomCode: string,
        nickname: string,
        cardId: string,
        selected: boolean
    ): Promise<boolean> {
        if (selected) {
            return gameRoomPersistence.pushVoteCard(roomCode, nickname, cardId);
        } else {
            return gameRoomPersistence.deleteVoteCard(roomCode, nickname, cardId);
        }
    }

    public async clearVotes(roomCode: string): Promise<void> {
        gameRoomPersistence.clearVotes(roomCode);
    }

    public async getAllVotes(roomCode: string): Promise<RoomVotes> {
        return gameRoomPersistence.getAllVotes(roomCode);
    }

    public async addDiscardedCards(roomCode: string, discardedCards: string[]): Promise<void> {
        gameRoomPersistence.addDiscardedCards(roomCode, discardedCards);
    }

    public async getDiscardedCards(roomCode: string): Promise<string[]> {
        return gameRoomPersistence.getDiscardedCards(roomCode);
    }

    public async deleteRoom(roomCode: string): Promise<void> {
        // Get deck ID before deleting room to clean up Redis
        const deckId = await this.getDeckId(roomCode);
        if (deckId) {
            try {
                const isDefault = await DeckService.isDefaultDeck(deckId);
                if (!isDefault) {
                    await DeckService.removeDeckFromRedis(deckId);
                }
            } catch (error) {
                // If we cannot verify default status, do not remove to avoid deleting default decks
                this.logger.warn('Failed to verify deck default status during room cleanup', {
                    roomCode,
                    deckId,
                    error: error instanceof Error ? error.message : String(error),
                });
            }
        }
        
        await gameRoomPersistence.deleteRoom(roomCode);
    }

    public async clearDiscardedCards(roomCode: string): Promise<void> {
        await gameRoomPersistence.clearDiscardedCards(roomCode);
    }

    public async clearHints(roomCode: string): Promise<void> {
        await gameRoomPersistence.clearHints(roomCode);
    }

    public async clearSecretCard(roomCode: string): Promise<void> {
        await gameRoomPersistence.clearSecretCard(roomCode);
    }

    public async clearGamePhase(roomCode: string): Promise<void> {
        await gameRoomPersistence.clearGamePhase(roomCode);
    }

    public async setAttemptingReconnect(roomCode: string, value: boolean): Promise<void> {
        await gameRoomPersistence.setAttemptingReconnect(roomCode, value);
    }

    public async getAttemptingReconnect(roomCode: string): Promise<boolean> {
        return gameRoomPersistence.getAttemptingReconnect(roomCode);
    }

    public async pushChatMessage(
        roomCode: string,
        nickname: string,
        senderSocketId: string,
        text: string
    ): Promise<void> {
        const MAX_LENGTH = 500;
        const trimmed = text.length > MAX_LENGTH ? text.substring(0, MAX_LENGTH) : text;
        const payload = {
            nickname: nickname,
            senderSocketId: senderSocketId,
            text: trimmed,
            timestamp: Date.now(),
        };
        await gameRoomPersistence.pushChatMessage(roomCode, payload);
    }

    public async getChatMessages(
        roomCode: string
    ): Promise<
        Array<{ nickname: string; senderSocketId?: string; text: string; timestamp: number }>
    > {
        return gameRoomPersistence.getChatMessages(roomCode);
    }

    public async clearChatMessages(roomCode: string): Promise<void> {
        await gameRoomPersistence.clearChatMessages(roomCode);
    }
}

export const gameRoomService = new GameRoomService();
