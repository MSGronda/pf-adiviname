export interface Hint {
    hint1: string;
    hint2: string;
}

export interface Deck {
    id: number;
    title: string;
    theme: string;
    cards: string[];
    hints: Hint[];
    ownerId?: number;
    isDefault?: boolean;
}
