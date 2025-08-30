import { NextFunction, Request, Response } from 'express';
import GeneralException from '../exceptions/general_exception';
import { StatusCodes } from 'http-status-codes';

const ExceptionHandlerMiddleware = (
    error: Error,
    request: Request,
    response: Response,
    _next: NextFunction
): void => {
    // Custom exceptions
    if (error instanceof GeneralException) {
        response.status(error.httpStatus).json({
            error: {
                request_id: request.headers.requestId,
                status_code: error.httpStatus,
                message: error.message,
                ...error.additionalFields,
            },
        });
        return;
    }

    // Cualquier otra exception
    if (error instanceof Error) {
        response.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
            error: {
                request_id: request.headers.requestId,
                status_code: StatusCodes.INTERNAL_SERVER_ERROR,
                message: 'Internal server error',
                error: 'internal_server_error',
            },
        });
        return;
    }
};

export default ExceptionHandlerMiddleware;
