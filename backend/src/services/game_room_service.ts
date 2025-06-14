import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import Environment from '../environment/environment';
import { InvalidJoinGameTokenException } from '../exceptions/game_room_exceptions';
import logger from '../logger/logger';
import { GameRoom, JoinGameToken } from '../models/game_room';
import { gameRoomPersistence } from "../persistence/game_room_persistence";

const JWT_SECRET = Environment.jwtSecret;
const JWT_EXPIRES_IN = '5m'; // or 300 seconds


export class GameRoomService {
    private logger = logger.child({ label: this.constructor.name });

    public async createRoom(username: string, deckId: number): Promise<{ code: string; token: string }> {
        const code = await gameRoomPersistence.createRoom(username, deckId);
         
        const { token, sessionId } = this.createJoinGameToken(code, username, true);
        await this.storeSession(sessionId);

        return { code, token }
    }

    public async getRoom(code: string): Promise<GameRoom> {
        return await gameRoomPersistence.getRoomInfo(code);
    }

    public async joinRoom(code: string, nickname: string): Promise<{ token: string }> {
        await gameRoomPersistence.joinRoom(code, nickname);
        
        // Creates the token for the ws connection, sessionId as nonce
        const { token, sessionId } = this.createJoinGameToken(code, nickname, false);
        await this.storeSession(sessionId);
        
        return { token };
    }

    private async storeSession(sessionId: string) {
        await gameRoomPersistence.storeSession(sessionId);
    }

    private createJoinGameToken(roomCode: string, nickname: string, isAdmin: boolean): { token: string, sessionId: string } {
        const sessionId = uuidv4(); // nonce
        const payload: JoinGameToken = { roomCode, nickname, sessionId, isAdmin };

        const token = jwt.sign(payload, JWT_SECRET, {
            expiresIn: JWT_EXPIRES_IN,
        });

        this.logger.info(`Created new JoinGameToken [room=${roomCode}, nickname=${nickname}]`)
        return { token, sessionId };
    }

    public verifyJoinGameToken(token: string): JoinGameToken {
        try {
            return jwt.verify(token, JWT_SECRET) as JoinGameToken;
        } catch (error) {
            throw new InvalidJoinGameTokenException();
        }
    }

    public async validateSession(sessionId: string): Promise<void> {
        await gameRoomPersistence.validateSession(sessionId);
    }
}

export const gameRoomService = new GameRoomService();


