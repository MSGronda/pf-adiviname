import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import session from "express-session";
import Environment from "./environment/environment";
import { StatusCodes } from "http-status-codes";
import { googleAuthController } from "./controllers/google_auth_controller";
import { gameRoomController } from "./controllers/game_room_controller";
import { geminiController } from "./controllers/gemini_controller";
import { PassportConfig } from "./auth/passport_config";
import ExceptionHandlerMiddleware from "./middlewares/exception_handler_middleware";
import authenticateToken from "./middlewares/auth_token_middleware";
import { Request, Response, NextFunction } from "express";

class App {
    private readonly app: express.Express;

    constructor() {
        this.app = express();
        this.setConfig();
        this.setRoutes();
    }

    public getApp() {
        return this.app;
    }

    private setConfig() {
        // Middlewares que usa express

        this.app.use(express.json());

        this.app.use(cookieParser());

        this.app.use(cors({
            origin: Environment.clientUrl,
            credentials: true
        }));

        this.app.use(session({                               // Manejo de session
            secret: Environment.jwtSecret,
            resave: false,
            saveUninitialized: false,
            cookie: {
                secure: Environment.https,
                httpOnly: true,
                maxAge: 24 * 60 * 60 * 1000 // Cookies duran 24 hs
            }
        }));

        // Configure Passport
        PassportConfig.configure(this.app);
    }

    private setRoutes() {
        this.app.use('/api/auth', googleAuthController.router);

        this.app.use('/api/game-room', gameRoomController.router);

        this.app.use('/api/gemini', geminiController.router);

        this.app.get('/health', (req, res) => {res.status(StatusCodes.OK).send()})

        // General exception handling (debe ser el último middleware)
        this.app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
            ExceptionHandlerMiddleware(err, req, res, next);
        });
    }
}

const appInstance = new App();
export default appInstance;