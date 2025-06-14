import { DeckPersistence } from "../persistence/deck_persistence";

export class DeckService {
    public static async getDeck(id: number) {
        return await DeckPersistence.getDeck(id);
    }
    
    public static async getAllDecks() {
        return await DeckPersistence.getAllDecks();
    }
}