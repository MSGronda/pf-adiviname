import GeneralException from "./general_exception";
import { StatusCodes } from "http-status-codes";

export class InvalidRequestException extends GeneralException {
    constructor(message: string = 'No token provided') {
        super(
            StatusCodes.UNAUTHORIZED,
            message,
            {
                error: 'invalid_request',
                error_description: message
            }
        );
    }
}

export class TokenExpiredException extends GeneralException {
    constructor(message: string = 'Token expired') {
        super(
            StatusCodes.UNAUTHORIZED,
            message,
            {
                error: 'expired_token',
                error_description: message
            }
        );
    }
}

export class InvalidTokenException extends GeneralException {
    constructor(message: string = 'Invalid token') {
        super(
            StatusCodes.UNAUTHORIZED,
            message,
            {
                error: 'invalid_token',
                error_description: message
            }
        );
    }
} 