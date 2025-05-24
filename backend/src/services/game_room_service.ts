import { GameRoomDoesNotExistException, GameRoomIsNotJoinableException, NicknameAlreadyInUseException } from '../exceptions/game_room_exceptions';
import redis from '../database/redis_client';
import logger from '../logger/logger';

const PREFIX = 'room:';
const META = 'meta';
const PLAYERS = 'players'
export const ACTIVE_ROOM_CODES = 'activeRoomCodes'

export class GameRoomService {
    private logger= logger.child({ label: this.constructor.name });

    private generateRandomIdx(): string {
        const letters = ['A', 'B', 'C', 'D'];
        const numbers = ['1', '2', '3', '4'];

        const randomLetter = letters[Math.floor(Math.random() * letters.length)];
        const randomNumber = numbers[Math.floor(Math.random() * numbers.length)];

        return `${randomLetter}${randomNumber}`;
    }
    public async createRoom(code: string, creatorId: string, username: string): Promise<string> {
        const secret_card_id = this.generateRandomIdx();

        const meta_key = `${PREFIX}${code}:${META}`;
        const meta_set_exists = await redis.exists(meta_key);
        if (meta_set_exists) {
            throw new Error('Room Meta Set already exists');
        }

        const players_key = `${PREFIX}${code}:${PLAYERS}`;
        const players_set_exists = await redis.exists(players_key);
        if (players_set_exists) {
            throw new Error('Room Players Set already exists');
        }

        await redis.hset(meta_key, {
            admin_id: creatorId,
            secret_key: secret_card_id
        });

        const player_data = {
            username,
            isAdmin: true
        }
        await redis.hset(players_key, creatorId, JSON.stringify(player_data));

        this.logger.info(`Created new room. [code=${code}, creatorId=${creatorId}]`);

        return code;
    }

    public async validateRoom(code: string): Promise<void> {
        const players_key = `${PREFIX}${code}:${PLAYERS}`;

        const exists = await redis.exists(players_key)
        if (!exists) {
            throw new GameRoomDoesNotExistException();
        }

        const joinable = true // TODO, chequear estado de sala
        if (!joinable) {
            throw new GameRoomIsNotJoinableException();
        }
    }

    public async joinRoom(code: string, playerId: string, nickname: string): Promise<void> {
        const players_key = `${PREFIX}${code}:${PLAYERS}`;
        const players_set_exists = await redis.exists(players_key);
        if (!players_set_exists){
            throw new Error('Room Players Set doesn\'t exist');
        }

        const joinable = true;
        if (!joinable) {
            throw new GameRoomIsNotJoinableException();
        }

        const currentPlayers = await redis.hgetall(players_key);

        for (const [, playerDataStr] of Object.entries(currentPlayers)) {
            const playerData = JSON.parse(playerDataStr);
            if (playerData.nickname === nickname) {
                throw new NicknameAlreadyInUseException();
            }
        }

        const player_data = {
            nickname,
            isAdmin: false
        }
        await redis.hset(players_key, playerId, JSON.stringify(player_data));

      this.logger.info(`Player joined room. [playerId=${playerId}, code=${code}]`);

    }

    private generateRandomCode(length = 6): string {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
          result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }

    public async generateUniqueRoomCode(length = 6, maxAttempts = 10): Promise<string> {
        for (let i = 0; i < maxAttempts; i++) {
            const code = this.generateRandomCode(length);
            const exists = await redis.sismember(ACTIVE_ROOM_CODES, code);
            if (!exists) {
                await redis.sadd(ACTIVE_ROOM_CODES, code);

              this.logger.info(`Created new room code. [code=${code}]`);

                return code;
            }
        }
        throw new Error('Failed to generate a unique room code after multiple attempts');
    }
}

export const gameRoomService = new GameRoomService();


