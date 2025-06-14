import { StatusCodes } from "http-status-codes";
import GeneralException from "./general_exception";

export class InvalidDeckException extends GeneralException {
    constructor(message: string = 'Couldn\'t create game room') {
        super(
            StatusCodes.NOT_FOUND,
            message,
            {
                error: 'could find deck',
                error_description: message
            }
        );
    }
}

