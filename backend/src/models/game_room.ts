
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