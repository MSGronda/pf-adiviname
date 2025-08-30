// Game phases as string literals instead of enum to avoid erasableSyntaxOnly issues
export type GamePhase =
    | 'waiting_for_hint'
    | 'hint_selected'
    | 'discussion_time'
    | 'voting_time'
    | 'round_results'
    | 'game_ended';

// Game phase constants for easier usage
export const GamePhases = {
    WaitingForHint: 'waiting_for_hint' as const,
    HintSelected: 'hint_selected' as const,
    DiscussionTime: 'discussion_time' as const,
    VotingTime: 'voting_time' as const,
    RoundResults: 'round_results' as const,
    GameEnded: 'game_ended' as const,
} as const;

export interface GameCardProps {
    id: string;
    text: string;
    voteCount: number;
    voters: string[] | null;
    isDiscarded: boolean;
}

export interface GameMaster {
    nickname: string;
    socketId: string;
    isAdmin: boolean;
}

export interface Deck {
    id: string;
    title: string;
    theme: string;
    cards: GameCardProps[];
    hints: string[];
}

export interface GameResult {
    result: 'win' | 'loss';
    secretCardId: string;
}
