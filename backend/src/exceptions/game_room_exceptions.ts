import GeneralException from "./general_exception";
import { StatusCodes } from "http-status-codes";

export class FailedToCreateRoomException extends GeneralException {
    constructor(message: string = 'Couldn\'t create game room') {
        super(
            StatusCodes.CONFLICT,
            message,
            {
                error: 'could not create game room',
                error_description: message
            }
        );
    }
}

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
    constructor(message: string = 'game room conflict') {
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
    constructor(message: string = 'nickname conflict') {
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

export class InvalidJoinGameTokenException extends GeneralException {
    constructor(message: string = 'invalid join game token') {
        super(
            StatusCodes.UNAUTHORIZED,
            message,
            {
                error: 'invalid join game token',
                error_description: message
            }
        )
    }
}
