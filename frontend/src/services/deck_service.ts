import { BaseApiService } from './base_api_service';
import type { DeckResponseDTO, DecksResponseDTO, DeckDTO } from './dtos/deck_dtos';

const DECK_API_ENDPOINT = 'deck';

export class DeckService extends BaseApiService {
    public static async getAllDecks() {
        try {
            const response = await this.fetchWithAuth<DecksResponseDTO>(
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

    public static async getDefaultDecks() {
        try {
            const response = await this.fetchWithoutAuth<DecksResponseDTO>(
                `${DECK_API_ENDPOINT}/default`,
                {
                    method: 'GET',
                }
            );

            return response.data;
        } catch (error: any) {
            throw error;
        }
    }

    public static async getMyDecks() {
        try {
            const response = await this.fetchWithAuth<DecksResponseDTO>(
                `${DECK_API_ENDPOINT}/my-decks`,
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

    public static async generateDeck(theme: string) {
        try {
            const response = await this.fetchWithAuth<DeckResponseDTO>(
                `${DECK_API_ENDPOINT}/generate`,
                {
                    method: 'POST',
                    data: { theme },
                }
            );

            return response.data;
        } catch (error: any) {
            throw error;
        }
    }

    public static async saveDeck(deck: DeckDTO) {
        try {
            const response = await this.fetchWithAuth<DeckResponseDTO>(
                `${DECK_API_ENDPOINT}/save`,
                {
                    method: 'POST',
                    data: { deck },
                }
            );

            return response.data;
        } catch (error: any) {
            throw error;
        }
    }
}
