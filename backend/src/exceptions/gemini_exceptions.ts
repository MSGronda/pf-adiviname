import GeneralException from "./general_exception";
import { StatusCodes } from "http-status-codes";

export class GeminiApiException extends GeneralException {
    constructor(message: string = 'Error communicating with Gemini API') {
        super(
            StatusCodes.BAD_GATEWAY,
            message,
            {
                error: 'gemini_api_error',
                error_description: message
            }
        );
    }
}

export class InvalidGeminiRequestException extends GeneralException {
    constructor(message: string = 'Invalid request for Gemini API') {
        super(
            StatusCodes.BAD_REQUEST,
            message,
            {
                error: 'invalid_gemini_request',
                error_description: message
            }
        );
    }
}