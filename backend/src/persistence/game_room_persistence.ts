import redis from '../database/redis_client';
import {
    FailedToCreateRoomException,
    GameRoomDoesNotExistException,
    GameRoomIsNotJoinableException,
    InvalidJoinGameTokenException,
    NicknameAlreadyInUseException,
} from '../exceptions/game_room_exceptions';
import logger from '../logger/logger';
import {
    GamePhase,
    GameRoom,
    GameRoomMetaInfo,
    GameRoomPlayer,
    GameRoomUserType,
    RoomState,
    RoomVotes,
} from '../models/game_room';

const ROOM_PREFIX = 'room';
const MAX_ROOM_JOIN_ATTEMPTS = 5;
const MAX_ROOM_CREATE_ATTEMPTS = 5;
const TOTAL_CARDS = 16;

export class GameRoomPersistence {
    private logger = logger.child({ label: this.constructor.name });

    private generateMetaInfoKey(code: string) {
        return `${ROOM_PREFIX}:${code}:meta`;
    }
    private generatePlayersInfoKey(code: string) {
        return `${ROOM_PREFIX}:${code}:players`;
    }
    private generateGameInfoKey(code: string) {
        return `${ROOM_PREFIX}:${code}:game`;
    }

    private generateVoteInfoKey(code: string) {
        return `${ROOM_PREFIX}:${code}:votes`;
    }

    private generateDiscardedCardsKey(code: string) {
        return `${ROOM_PREFIX}:${code}:discardedCards`;
    }

    private generateAttemptingReconnectKey(code: string) {
        return `${ROOM_PREFIX}:${code}:attemptingReconnect`;
    }

    private generateChatKey(code: string) {
        return `${ROOM_PREFIX}:${code}:chat`;
    }

    private generateRandomIdx(): string {
        return Math.floor(Math.random() * TOTAL_CARDS).toString();
    }

    private generateRoomSessionsKey(roomCode: string) {
        return `room:${roomCode}:sessions`;
    }

    private generateSessionKey(sessionId: string) {
        return `session:${sessionId}`;
    }
    private generateSessionSocketKey(sessionId: string) {
        return `session:${sessionId}:socket`;
    }

    private generateRandomCode(length = 6): string {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }

    public async createRoom(username: string, deckId: number): Promise<string> {
        let creationAttempts = 0;
        while (creationAttempts < MAX_ROOM_CREATE_ATTEMPTS) {
            const code = this.generateRandomCode();
            const metaInfo = this.generateMetaInfoKey(code);
            const playersInfo = this.generatePlayersInfoKey(code);
            const gameInfo = this.generateGameInfoKey(code);

            // Usamos multi para poder fijarnos si existe y luego insert, si es que no existe.
            // Esto evitas race conditions dado que se hace de forma atomica.
            const multi = redis.multi();

            multi.hsetnx(metaInfo, 'admin', username);
            // multi.hsetnx(metaInfo, "secret_key", this.generateRandomIdx());
            multi.hsetnx(metaInfo, 'deckId', deckId.toString());
            multi.hsetnx(playersInfo, username, GameRoomUserType.ADMIN);
            multi.hsetnx(gameInfo, 'state', 'lobby');

            const results = await multi.exec();

            if (!results || results.some(([error, result]) => error || (result as number) === 0)) {
                creationAttempts++;
                this.logger.debug(
                    `Unable to create room. Trying again... [code=${code}, creatorId=${username}]`
                );
            } else {
                this.logger.info(
                    `Created new room. [code=${code}, creator=${username}, deckId=${deckId}]`
                );
                return code;
            }
        }

        throw new FailedToCreateRoomException();
    }

    public async getRoomInfo(code: string): Promise<GameRoom> {
        const metaInfo = this.generateMetaInfoKey(code);
        const playersInfo = this.generatePlayersInfoKey(code);

        const response = await redis.multi().hgetall(metaInfo).hgetall(playersInfo).exec();

        if (!response) {
            throw new Error('Something went wrong');
        }

        const [[metaErrors, meta], [playerErrors, players]] = response;

        if (
            metaErrors ||
            !meta ||
            Object.keys(meta).length === 0 ||
            playerErrors ||
            !players ||
            Object.keys(players).length === 0
        ) {
            throw new GameRoomDoesNotExistException();
        }

        // TODO: Check if room is joinable

        return {
            metaInfo: meta as GameRoomMetaInfo,
            players: Object.entries(players).map(
                ([nickname, type]) =>
                    <GameRoomPlayer>{
                        nickname: nickname,
                        type:
                            Number(type) === GameRoomUserType.ADMIN
                                ? GameRoomUserType.ADMIN
                                : GameRoomUserType.PLAYER,
                    }
            ),
        };
    }

    public async joinRoom(code: string, username: string): Promise<void> {
        const playersInfo = this.generatePlayersInfoKey(code);
        const gameInfo = this.generateGameInfoKey(code);

        // Lo hacemos todo de una, de forma atomica usando Lua (si o si hay que hacerlo asi)
        const result = await redis.eval(
            `
            if redis.call('EXISTS', KEYS[1]) == 0 then
                return 0  -- Room does not exist
            end

            local state = redis.call('HGET', KEYS[2], 'state')
            if state ~= 'lobby' then
                return 3  -- Invalid state
            end

            local result = redis.call('HSETNX', KEYS[1], ARGV[1], ARGV[2])
            return result == 1 and 1 or 2`,
            2,
            playersInfo,
            gameInfo,
            username,
            GameRoomUserType.PLAYER
        );

        switch (Number(result)) {
            case 0:
                throw new GameRoomDoesNotExistException();
            case 2:
                throw new NicknameAlreadyInUseException();
            case 3:
                throw new GameRoomIsNotJoinableException();
            case 1:
                this.logger.info(`Player joined room. [code=${code}, username=${username}]`);
                break;
            default:
                throw new Error('Unexpected result from room join operation');
        }
    }

    public async getGameRoomPlayers(roomCode: string): Promise<GameRoomPlayer[]> {
        const playersKey = this.generatePlayersInfoKey(roomCode);

        const playersMap = await redis.hgetall(playersKey);

        const players: GameRoomPlayer[] = Object.entries(playersMap).map(([nickname, typeStr]) => ({
            nickname,
            type: Number(typeStr) as GameRoomUserType,
        }));

        return players;
    }

    public async storeSession(
        roomCode: string,
        sessionId: string,
        data: { roomCode: string; nickname: string; isAdmin: boolean; used: boolean }
    ): Promise<void> {
        const roomSessionKey = this.generateRoomSessionsKey(roomCode);
        const sessionKey = this.generateSessionKey(sessionId);

        const pipeline = redis.multi();
        pipeline.sadd(roomSessionKey, sessionId);
        pipeline.set(sessionKey, JSON.stringify(data), 'EX', 3600);

        await pipeline.exec();
    }

    public async getSession(sessionId: string) {
        const key = this.generateSessionKey(sessionId);
        const session = await redis.get(key);
        return session ? JSON.parse(session) : null;
    }

    public async validateSession(sessionId: string): Promise<void> {
        const key = this.generateSessionKey(sessionId);
        const raw = await redis.get(key);
        if (!raw) {
            throw new InvalidJoinGameTokenException();
        }
        const session = JSON.parse(raw);
        if (session.used) {
            throw new InvalidJoinGameTokenException();
        }
        // Marcar como usado
        session.used = true;
        await redis.set(key, JSON.stringify(session), 'EX', 3600);
    }

    public async deleteSession(roomCode: string, sessionId: string): Promise<void> {
        const roomSessionKey = this.generateRoomSessionsKey(roomCode);
        const sessionKey = this.generateSessionKey(sessionId);

        await redis.srem(roomSessionKey, sessionId);
        await redis.del(sessionKey);
    }

    public async deleteRoomSessions(roomCode: string): Promise<void> {
        const roomSessionsKey = this.generateRoomSessionsKey(roomCode);

        const sessionIds = await redis.smembers(roomSessionsKey);
        if (sessionIds.length > 0) {
            const keys = sessionIds.map(id => this.generateSessionKey(id));
            await redis.del(...keys);
            await redis.del(roomSessionsKey);
        }
    }

    // This method is only used for the handle reconnect, given that they where disconnected, they have been removed
    public async addPlayerToRoom(
        roomCode: string,
        nickname: string,
        isAdmin: boolean
    ): Promise<void> {
        const playersKey = this.generatePlayersInfoKey(roomCode);

        const existingType = await redis.hget(playersKey, nickname);
        if (existingType !== null) {
            // Player already exists, this can happen during reconnection
            // Just update the user type if it's different
            const userType = isAdmin ? GameRoomUserType.ADMIN : GameRoomUserType.PLAYER;
            if (existingType !== userType.toString()) {
                await redis.hset(playersKey, nickname, userType);
            }
            return; // Don't throw error, just return
        }

        const userType = isAdmin ? GameRoomUserType.ADMIN : GameRoomUserType.PLAYER;
        await redis.hset(playersKey, nickname, userType);
    }

    public async removePlayerFromRoom(roomCode: string, sessionId: string): Promise<void> {
        const session = await this.getSession(sessionId);
        if (!session) {
            return;
        }

        const players_key = this.generatePlayersInfoKey(roomCode);
        const nickname = session.nickname;
        await redis.hdel(players_key, nickname);
    }

    public async setSocketBinding(sessionId: string, socketId: string): Promise<void> {
        const socketBindingKey = this.generateSessionSocketKey(sessionId);
        await redis.set(socketBindingKey, socketId, 'EX', 3600);
    }

    public async getSocketBinding(sessionId: string): Promise<string | null> {
        const socketBindingKey = this.generateSessionSocketKey(sessionId);
        return await redis.get(socketBindingKey);
    }

    public async clearSocketBinding(sessionId: string): Promise<void> {
        const socketBindingKey = this.generateSessionSocketKey(sessionId);
        await redis.del(socketBindingKey);
    }

    public async setRoomState(roomCode: string, state: string): Promise<void> {
        const key = this.generateGameInfoKey(roomCode);
        await redis.hset(key, 'state', state);
    }

    public async getRoomState(roomCode: string): Promise<RoomState> {
        const key = this.generateGameInfoKey(roomCode);
        const state = await redis.hget(key, 'state');
        if (state === null) {
            // Todo handle correctly?
            throw new Error('Room state not found');
        }
        return state as RoomState;
    }

    public async initializeGameFlow(roomCode: string): Promise<void> {
        const key = this.generateGameInfoKey(roomCode);
        await redis.hset(key, [
            'phase',
            GamePhase.WaitingForHint,
            'currentHintIndex',
            0,
            'selectedHints',
            JSON.stringify([]),
        ]);
    }

    public async getRoomPhase(roomCode: string): Promise<GamePhase | null> {
        const key = this.generateGameInfoKey(roomCode);
        const phase = await redis.hget(key, 'phase');
        return phase as GamePhase | null;
    }

    public async setRoomPhase(roomCode: string, phase: GamePhase): Promise<void> {
        const key = this.generateGameInfoKey(roomCode);
        await redis.hset(key, 'phase', phase);
    }

    public async pushSelectedHint(roomCode: string, hint: string): Promise<number> {
        const key = this.generateGameInfoKey(roomCode);

        // Retrieve current hints
        const raw = await redis.hget(key, 'selectedHints');
        const hints = raw ? JSON.parse(raw) : [];

        // Add the new hint
        hints.push(hint);

        // Save the updated list
        await redis.hset(key, 'selectedHints', JSON.stringify(hints));

        return hints.length - 1; // return the index of the new hint
    }

    // for when the round ends
    public async increaseHintIndex(roomCode: string): Promise<void> {
        const key = this.generateGameInfoKey(roomCode);
        await redis.hincrby(key, 'currentHintIndex', 1);
    }

    public async getHints(roomCode: string): Promise<string[]> {
        const key = this.generateGameInfoKey(roomCode);
        const raw = await redis.hget(key, 'selectedHints');
        const hints = raw ? JSON.parse(raw) : [];
        return hints;
    }

    public async getHintsCount(roomCode: string): Promise<number | null> {
        const key = this.generateGameInfoKey(roomCode);

        const count = await redis.hget(key, 'currentHintIndex');

        return Number(count);
    }

    public async setShuffledHints(
        roomCode: string,
        hints: Array<{ hint1: string; hint2: string }>
    ): Promise<void> {
        const key = this.generateGameInfoKey(roomCode);
        await redis.hset(key, 'shuffledHints', JSON.stringify(hints));
    }

    public async getShuffledHints(
        roomCode: string
    ): Promise<Array<{ hint1: string; hint2: string }> | null> {
        const key = this.generateGameInfoKey(roomCode);
        const raw = await redis.hget(key, 'shuffledHints');
        if (!raw) return null;
        try {
            return JSON.parse(raw);
        } catch {
            return null;
        }
    }

    public async generateSecretCardId(roomCode: string): Promise<string> {
        const key = this.generateGameInfoKey(roomCode);
        const secretCardId = this.generateRandomIdx();

        await redis.hset(key, 'secret_key', secretCardId);

        return secretCardId;
    }

    public async getSecretCardId(roomCode: string): Promise<string | null> {
        const key = this.generateGameInfoKey(roomCode);

        return await redis.hget(key, 'secret_key');
    }

    public async selectGameMaster(roomCode: string): Promise<string | null> {
        const playersKey = this.generatePlayersInfoKey(roomCode);
        const gameKey = this.generateGameInfoKey(roomCode);

        const usernames = await redis.hkeys(playersKey); // gets all field names (usernames)

        if (usernames.length === 0) {
            return null;
        }

        const randomIndex = Math.floor(Math.random() * usernames.length);
        const selectedNickname = usernames[randomIndex];

        await redis.hset(gameKey, 'gameMasterNickname', selectedNickname);

        return selectedNickname;
    }

    public async getCurrentGameMaster(roomCode: string): Promise<string | null> {
        const gameKey = this.generateGameInfoKey(roomCode);
        return await redis.hget(gameKey, 'gameMasterNickname');
    }

    public async getDeckId(roomCode: string): Promise<number | null> {
        const key = this.generateMetaInfoKey(roomCode);

        const deckId = await redis.hget(key, 'deckId');
        if (deckId === null || deckId === undefined || deckId === '') {
            return null;
        }
        const num = Number(deckId);
        return Number.isNaN(num) ? null : num;
    }

    public async changeDeckId(roomCode: string, deckId: string) {
        const key = this.generateMetaInfoKey(roomCode);

        await redis.hset(key, 'deckId', deckId);
    }

    public async pushVoteCard(
        roomCode: string,
        nickname: string,
        cardId: string
    ): Promise<boolean> {
        const voteInfoKey = this.generateVoteInfoKey(roomCode);
        const discardedKey = this.generateDiscardedCardsKey(roomCode);

        // verificacion de que no sea una carta eliminada
        const isDiscarded = await redis.sismember(discardedKey, cardId);
        if (isDiscarded) {
            // TODO: change to something more approapiate
            throw new Error('Cannot vote on a discarded card.');
        }

        const existingVotesJson = await redis.hget(voteInfoKey, nickname);

        const votes: string[] = existingVotesJson ? JSON.parse(existingVotesJson) : [];

        if (!votes.includes(cardId)) {
            votes.push(cardId);
            await redis.hset(voteInfoKey, nickname, JSON.stringify(votes));
            return true;
        }
        return false; // Card already voted by this user, no change made
    }

    public async deleteVoteCard(
        roomCode: string,
        nickname: string,
        cardId: string
    ): Promise<boolean> {
        const voteInfoKey = this.generateVoteInfoKey(roomCode);
        const discardedKey = this.generateDiscardedCardsKey(roomCode);

        // verificacion de que no sea una carta eliminada
        const isDiscarded = await redis.sismember(discardedKey, cardId);
        if (isDiscarded) {
            // TODO: idem anterior
            throw new Error('Cannot unvote a discarded card.');
        }

        const existingVotesJson = await redis.hget(voteInfoKey, nickname);

        if (!existingVotesJson) {
            return false;
        }

        const votes: string[] = JSON.parse(existingVotesJson);
        // Only proceed if the card was actually voted
        if (!votes.includes(cardId)) {
            return false;
        }
        const updatedVotes = votes.filter(v => v !== cardId);

        if (updatedVotes.length === 0) {
            await redis.hdel(voteInfoKey, nickname); // remove empty field
        } else {
            await redis.hset(voteInfoKey, nickname, JSON.stringify(updatedVotes));
        }

        return true;
    }

    public async clearVotes(roomCode: string): Promise<void> {
        const key = this.generateVoteInfoKey(roomCode);

        // Delete the Redis key that stores the votes for this room
        await redis.del(key);
    }

    public async getAllVotes(roomCode: string): Promise<RoomVotes> {
        const voteInfoKey = this.generateVoteInfoKey(roomCode);

        const rawVotes = await redis.hgetall(voteInfoKey);

        const parsedVotes: RoomVotes = {};

        for (const [nickname, votesJson] of Object.entries(rawVotes)) {
            try {
                parsedVotes[nickname] = JSON.parse(votesJson);
            } catch {
                parsedVotes[nickname] = []; // fallback if JSON is broken
            }
        }

        return parsedVotes;
    }

    public async addDiscardedCards(roomCode: string, discardedCards: string[]): Promise<void> {
        const discardedKey = this.generateDiscardedCardsKey(roomCode);
        if (discardedCards.length > 0) {
            await redis.sadd(discardedKey, ...discardedCards);
        }
    }

    public async getDiscardedCards(roomCode: string): Promise<string[]> {
        const discardedKey = this.generateDiscardedCardsKey(roomCode);
        const discarded = await redis.smembers(discardedKey);
        return discarded;
    }

    public async deleteRoom(roomCode: string): Promise<void> {
        const metaKey = this.generateMetaInfoKey(roomCode);
        const playersKey = this.generatePlayersInfoKey(roomCode);
        const gameKey = this.generateGameInfoKey(roomCode);
        const voteKey = this.generateVoteInfoKey(roomCode);
        const attemptingReconnectKey = this.generateAttemptingReconnectKey(roomCode);
        const discardedKey = this.generateDiscardedCardsKey(roomCode);

        // Delete all room-related keys from Redis
        await redis.del(metaKey, playersKey, gameKey, voteKey, attemptingReconnectKey, discardedKey);
        await this.deleteRoomSessions(roomCode);

        this.logger.info(`Completely deleted room from Redis [roomCode=${roomCode}]`);
    }

    public async clearDiscardedCards(roomCode: string): Promise<void> {
        const discardedKey = this.generateDiscardedCardsKey(roomCode);

        // Delete the Redis key that stores the discarded cards for this room
        await redis.del(discardedKey);

        this.logger.debug(`Cleared discarded cards for room [roomCode=${roomCode}]`);
    }

    public async clearHints(roomCode: string): Promise<void> {
        const key = this.generateGameInfoKey(roomCode);

        // Clear selected hints and reset hint index
        await redis.hset(key, [
            'selectedHints', JSON.stringify([]),
            'currentHintIndex', 0,
            'shuffledHints', JSON.stringify([])
        ]);

        this.logger.debug(`Cleared hints for room [roomCode=${roomCode}]`);
    }

    public async clearSecretCard(roomCode: string): Promise<void> {
        const key = this.generateGameInfoKey(roomCode);

        // Remove the secret card ID
        await redis.hdel(key, 'secret_key');

        this.logger.debug(`Cleared secret card for room [roomCode=${roomCode}]`);
    }

    public async clearGamePhase(roomCode: string): Promise<void> {
        const key = this.generateGameInfoKey(roomCode);

        // Clear the game phase (this will be reset when a new game starts)
        await redis.hdel(key, 'phase');

        this.logger.debug(`Cleared game phase for room [roomCode=${roomCode}]`);
    }

    public async pushChatMessage(
        roomCode: string,
        message: { nickname: string; senderSocketId?: string; text: string; timestamp: number }
    ): Promise<void> {
        const key = this.generateChatKey(roomCode);

        await redis.rpush(key, JSON.stringify(message));

        await redis.ltrim(key, -200, -1); // Limitar hasta 200 mensajes
    }
    public async getChatMessages(
        roomCode: string
    ): Promise<
        Array<{ nickname: string; senderSocketId?: string; text: string; timestamp: number }>
    > {
        const key = this.generateChatKey(roomCode);
        const raw = await redis.lrange(key, 0, -1);
        return raw
            .map(r => {
                try {
                    return JSON.parse(r);
                } catch {
                    return null;
                }
            })
            .filter(Boolean) as Array<{
                nickname: string;
                senderSocketId?: string;
                text: string;
                timestamp: number;
            }>;
    }

    public async clearChatMessages(roomCode: string): Promise<void> {
        const key = this.generateChatKey(roomCode);
        await redis.del(key);
    }

    public async setAttemptingReconnect(roomCode: string, value: boolean): Promise<void> {
        const key = this.generateAttemptingReconnectKey(roomCode);

        await redis.set(key, value.toString());
    }

    public async getAttemptingReconnect(roomCode: string): Promise<boolean> {
        const key = this.generateAttemptingReconnectKey(roomCode);

        const value = await redis.get(key);
        return value === 'true';
    }
}

export const gameRoomPersistence = new GameRoomPersistence();
