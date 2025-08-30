export enum GameRoomUserType {
    ADMIN = 1,
    PLAYER = 2,
}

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
