import jwt from "jsonwebtoken";
import Environment from "../environment/environment";
import {NextFunction, Request, Response} from "express";


// El middleware que autentica al usaurio cuando hace un pedido a un endpoint protegido
function authenticateToken(req: Request, res: Response, next: NextFunction) {
    const token = req.cookies.token || req.headers.authorization?.split(' ')[1];

    if (!token) {
        res.status(401).json({ 
            error: 'invalid_request',
            error_description: 'No token provided'
        });
        return;
    }

    try {
        const decoded = jwt.verify(token, Environment.jwtSecret);

        // La user data guardada en el Token se extrae y guarda para los siguentes handlers
        req.user = (decoded as any).user;

        next();
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            res.status(401).json({ 
                error: 'expired_token',
                error_description: 'The access token has expired'
            });
        } else if (error instanceof jwt.JsonWebTokenError) {
            res.status(401).json({ 
                error: 'invalid_token',
                error_description: 'The access token is invalid'
            });
        } else {
            res.status(401).json({ 
                error: 'invalid_token',
                error_description: 'Authentication error'
            });
        }
        return;
    }
}

export default authenticateToken;