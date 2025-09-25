export interface HintDTO {
    hint1: string;
    hint2: string;
}

export interface DeckDTO {
    id: number;
    title: string;
    theme: string;
    cards: string[];
    hints: HintDTO[];
    isDefault?: boolean;
}

export interface DecksResponseDTO {
    decks: DeckDTO[];
}

export interface DeckResponseDTO {
    deck: DeckDTO;
}
