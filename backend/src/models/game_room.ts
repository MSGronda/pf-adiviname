
export enum GameRoomUserType {
    ADMIN = 1,
    PLAYER = 2
}

export interface GameRoomPlayer {
    nickname: string;
    type: GameRoomUserType;
}

export interface GameRoomMetaInfo {
    admin: string;
}

export interface GameRoom {
    metaInfo: GameRoomMetaInfo;
    players: GameRoomPlayer[]
}

export interface JoinGameToken {
    roomCode: string;
    nickname: string;
    sessionId: string;
    isAdmin: boolean;
}

export enum RoomState {
    Lobby = 'lobby',
    InGame = 'in_game'
}

export enum GamePhase {
    WaitingForHint = 'waiting_for_hint',         // Game master must select a hint
    HintSelected = 'hint_selected',              // A hint was selected, about to move to discussion
    DiscussionTime = 'discussion_time',          // All players discuss what cards to discard
    VotingTime = 'voting_time',                  // Players vote on which cards to discard
    RoundResults = 'round_results',              // Discard cards if quorum reached
    GameEnded = 'game_ended'                       // Final state after last round
}

export interface RoomVotes {
    [nickname: string]: string[];
}