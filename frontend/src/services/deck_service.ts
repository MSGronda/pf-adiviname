import { BaseApiService } from './base_api_service';
import type { DeckResponseDTO, DecksResponseDTO } from './dtos/deck_dtos';

const DECK_API_ENDPOINT = 'deck';

export class DeckService extends BaseApiService {
    public static async getAllDecks() {
        try {
            const response = await this.fetchWithoutAuth<DecksResponseDTO>(
                `${DECK_API_ENDPOINT}/`,
                {
                    method: 'GET',
                }
            );

            return response.data;
        } catch (error: any) {
            throw error;
        }
    }

    public static async getDeck(id: number) {
        try {
            const response = await this.fetchWithoutAuth<DeckResponseDTO>(
                `${DECK_API_ENDPOINT}/${id}`,
                {
                    method: 'GET',
                }
            );

            return response.data;
        } catch (error: any) {
            throw error;
        }
    }
}
