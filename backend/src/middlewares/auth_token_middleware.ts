
import jwt from "jsonwebtoken";
import Environment from "../environment/environment";
import {NextFunction, Request, Response} from "express";


// El middleware que autentica al usaurio cuando hace un pedido a un endpoint protegido

function authenticateToken(req: Request, res: Response, next: NextFunction) {
    const token = req.cookies.token || req.headers.authorization?.split(' ')[1];

    if (!token) {
        res.status(401).json({ message: 'Unauthorized' });
        return;
    }

    try {
        const decoded = jwt.verify(token, Environment.jwtSecret);

        // La user data guardada en el Token se extrae y guarda para los siguentes handlers
        req.user = (decoded as any).user;

        next();
    } catch (error) {
        res.status(401).json({ message: 'Invalid token' });
        return;
    }
}

export default authenticateToken;