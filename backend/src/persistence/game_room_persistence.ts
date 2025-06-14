import redis from "../database/redis_client";
import {
    FailedToCreateRoomException,
    GameRoomDoesNotExistException,
    InvalidJoinGameTokenException,
    NicknameAlreadyInUseException
} from "../exceptions/game_room_exceptions";
import logger from "../logger/logger";
import { GameRoom, GameRoomMetaInfo, GameRoomPlayer, GameRoomUserType } from "../models/game_room";

const ROOM_PREFIX = 'room';
const MAX_ROOM_JOIN_ATTEMPTS = 5;
const MAX_ROOM_CREATE_ATTEMPTS = 5;

export class GameRoomPersistence{
    private logger = logger.child({ label: this.constructor.name });

    private generateMetaInfoKey(code: string) {
        return `${ROOM_PREFIX}:${code}:meta`
    }
    private generatePlayersInfoKey(code: string) {
        return `${ROOM_PREFIX}:${code}:players`
    }

    private generateRandomIdx(): string {
        const letters = ['A', 'B', 'C', 'D'];
        const numbers = ['1', '2', '3', '4'];

        const randomLetter = letters[Math.floor(Math.random() * letters.length)];
        const randomNumber = numbers[Math.floor(Math.random() * numbers.length)];

        return `${randomLetter}${randomNumber}`;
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
        while(creationAttempts < MAX_ROOM_CREATE_ATTEMPTS) {
            
            const code = this.generateRandomCode();
            const metaInfo = this.generateMetaInfoKey(code);
            const playersInfo = this.generatePlayersInfoKey(code);
            
            // Usamos multi para poder fijarnos si existe y luego insert, si es que no existe.
            // Esto evitas race conditions dado que se hace de forma atomica. 
            const multi = redis.multi();

            multi.hsetnx(metaInfo, "admin", username);
            multi.hsetnx(metaInfo, "secret_key", this.generateRandomIdx());
            multi.hsetnx(metaInfo, "deckId", deckId.toString());
            multi.hsetnx(playersInfo, username, GameRoomUserType.ADMIN);

            const results = await multi.exec();
            
            if(!results || results.some(([error, result]) => error || result as number == 0)){
                creationAttempts++;
                this.logger.debug(`Unable to create room. Trying again... [code=${code}, creatorId=${username}]`)
            }
            else {
                this.logger.info(`Created new room. [code=${code}, creator=${username}, deckId=${deckId}]`);
                return code;
            }
        }

        throw new FailedToCreateRoomException();
    }

    public async getRoomInfo(code: string): Promise<GameRoom> {
        
        const metaInfo = this.generateMetaInfoKey(code);
        const playersInfo = this.generatePlayersInfoKey(code);

        const response = await redis.multi()
            .hgetall(metaInfo)
            .hgetall(playersInfo)
        .exec();

        if (!response){
            throw new Error("Something went wrong");
        }
        
        const [[metaErrors, meta], [playerErrors, players]] = response;

        if(metaErrors || !meta || Object.keys(meta).length === 0 || playerErrors || !players || Object.keys(players).length === 0) {
            throw new GameRoomDoesNotExistException();
        }      

        // TODO: Check if room is joinable
    
        return {
            metaInfo: meta as GameRoomMetaInfo,
            players: Object.entries(players).map(([nickname, type]) => <GameRoomPlayer>{
                nickname: nickname,
                type: Number(type) === GameRoomUserType.ADMIN ? GameRoomUserType.ADMIN : GameRoomUserType.PLAYER 
            })
        }
    
    }

    public async joinRoom(code: string, username: string): Promise<void> {
        const playersInfo = this.generatePlayersInfoKey(code);
        
        // Lo hacemos todo de una, de forma atomica usando Lua (si o si hay que hacerlo asi)
        const result = await redis.eval(
            `
            if redis.call('EXISTS', KEYS[1]) == 0 then
                return 0  -- Room does not exist
            end
            local result = redis.call('HSETNX', KEYS[1], ARGV[1], ARGV[2])
            return result == 1 and 1 or 2`, 
            1,
            playersInfo,
            username,
            GameRoomUserType.PLAYER  
        );

        switch(Number(result)) {
            case 0:
                throw new GameRoomDoesNotExistException();
            case 2:
                throw new NicknameAlreadyInUseException();
            case 1:
                this.logger.info(`Player joined room. [code=${code}, username=${username}]`);
                break;
            default:
                throw new Error("Unexpected result from room join operation");
        }
    }

    public async storeSession(sessionId: string) {
        await redis.set(`session:${sessionId}`, 'valid', 'EX', 300); // 5 min TTL
    }

    public async validateSession(sessionId: string): Promise<void> {
        const session = await redis.getdel(`session:${sessionId}`); // For atomicity, automatically deletes if success
        if (!session || session != 'valid') {
            this.logger.warn(`Invalid or reused sessionId: ${sessionId}`);
            throw new InvalidJoinGameTokenException();
        }
    }

}

export const gameRoomPersistence = new GameRoomPersistence();