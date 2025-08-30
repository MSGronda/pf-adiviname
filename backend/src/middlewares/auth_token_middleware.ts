import jwt from 'jsonwebtoken';
import Environment from '../environment/environment';
import { NextFunction, Request, Response } from 'express';
import {
    InvalidRequestException,
    TokenExpiredException,
    InvalidTokenException,
} from '../exceptions/auth_exceptions';

// El middleware que autentica al usaurio cuando hace un pedido a un endpoint protegido
function authenticateToken(req: Request, res: Response, next: NextFunction) {
    const token = req.cookies.token || req.headers.authorization?.split(' ')[1];

    if (!token) {
        throw new InvalidRequestException();
    }

    try {
        const decoded = jwt.verify(token, Environment.jwtSecret);

        // La user data guardada en el Token se extrae y guarda para los siguentes handlers
        req.user = (decoded as any).user;

        next();
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            throw new TokenExpiredException();
        } else if (error instanceof jwt.JsonWebTokenError) {
            throw new InvalidTokenException();
        } else {
            throw new InvalidTokenException('Authentication error');
        }
    }
}

export default authenticateToken;
