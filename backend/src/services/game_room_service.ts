import logger from '../logger/logger';
import { GameRoom } from '../models/game_room';
import {gameRoomPersistence} from "../persistance/game_room_persistance";

export class GameRoomService {
    private logger = logger.child({ label: this.constructor.name });

    public async createRoom(username: string): Promise<string> {
        return await gameRoomPersistence.createRoom(username);
    }

    public async getRoom(code: string): Promise<GameRoom> {
        return await gameRoomPersistence.getRoomInfo(code);
    }

    public async joinRoom(code: string, nickname: string): Promise<void> {
        await gameRoomPersistence.joinRoom(code, nickname);
    }

}

export const gameRoomService = new GameRoomService();


