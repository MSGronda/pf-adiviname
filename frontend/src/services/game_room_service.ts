import { BaseApiService } from './base_api_service';
import type { GameRoomCreateDTO, GameRoomDTO, GameRoomJoinDTO } from './dtos/game_room_dtos';
import type { DeckDTO } from './dtos/deck_dtos';

const GAME_ROOM_API_ENDPOINT = 'game-room';

export class GameRoomService extends BaseApiService {
    public static async getRoom(code: string) {
        try {
            const response = await this.fetchWithoutAuth<GameRoomDTO>(
                `${GAME_ROOM_API_ENDPOINT}/${code}`,
                { method: 'GET' }
            );

            return response.data;
        } catch (error: any) {
            // Re-throw to handle in component
            throw error;
        }
    }

    public static async joinRoom(code: string, nickname: string) {
        try {
            const response = await this.fetchWithoutAuth<GameRoomJoinDTO>(
                `${GAME_ROOM_API_ENDPOINT}/${code}/players`,
                { method: 'POST', params: { code }, data: { nickname } }
            );

            return response.data;
        } catch (error: any) {
            // Re-throw to handle in component
            throw error;
        }
    }

    public static async createRoom(deckId: number) {
        try {
            const response = await this.fetchWithAuth<GameRoomCreateDTO>(
                `${GAME_ROOM_API_ENDPOINT}/`,
                {
                    method: 'POST',
                    data: { deckId },
                }
            );

            return response.data;
        } catch (error: any) {
            // Re-throw to handle in component
            throw error;
        }
    }

    public static async createRoomWithTempDeck(tempDeck: DeckDTO) {
        try {
            const response = await this.fetchWithAuth<GameRoomCreateDTO>(
                `${GAME_ROOM_API_ENDPOINT}/`,
                {
                    method: 'POST',
                    data: { tempDeck },
                }
            );

            return response.data;
        } catch (error: any) {
            // Re-throw to handle in component
            throw error;
        }
    }
}
