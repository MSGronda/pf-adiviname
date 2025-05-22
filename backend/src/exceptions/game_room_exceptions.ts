import GeneralException from "./general_exception";
import { StatusCodes } from "http-status-codes";

export class GameRoomDoesNotExistException extends GeneralException {
    constructor(message: string = 'Game room does not exist') {
        super(
            StatusCodes.NOT_FOUND,
            message,
            {
                error: 'game room not found',
                error_description: message
            }
        );
    }
}

export class GameRoomIsNotJoinableException extends GeneralException {
    constructor(message: string = 'Game Room no longer joinable') {
        super(
            StatusCodes.CONFLICT,
            message,
            {
                error: 'game room conflict',
                error_description: message
            }
        );
    }
}

export class NicknameAlreadyInUseException extends GeneralException {
    constructor(message: string = 'Nickname already taken in this room') {
        super(
            StatusCodes.CONFLICT,
            message,
            {
                error: 'nickname conflict',
                error_description: message
            }
        );
    }
}

