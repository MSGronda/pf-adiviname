
export type GameRoomUserType = 1 | 2;

export const GameRoomUserType = {
    ADMIN: 1 as GameRoomUserType,
    PLAYER: 2 as GameRoomUserType,
};

export interface GameRoomPlayerDTO {
    nickname: string;
    type: GameRoomUserType;
}

export interface GameRoomMetaInfoDTO {
    admin: string;
}

export interface GameRoomDTO {
    metaInfo: GameRoomMetaInfoDTO;
    players: GameRoomPlayerDTO[];
}

export interface GameRoomJoinDTO {
    message: string;
    token: string;
}

export interface GameRoomCreateDTO {
    code: string;
    token: string;
}
