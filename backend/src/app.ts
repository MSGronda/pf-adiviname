import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import session from 'express-session';
import { StatusCodes } from 'http-status-codes';
import { PassportConfig } from './auth/passport_config';
import { gameRoomController } from './controllers/game_room_controller';
import { googleAuthController } from './controllers/google_auth_controller';
import Environment from './environment/environment';
import ExceptionHandlerMiddleware from './middlewares/exception_handler_middleware';
import { DeckPersistence } from './persistence/deck_persistence';
import { DeckService } from './services/deck_service';
import { deckController } from './controllers/deck_controller';

class App {
    private readonly app: express.Express;

    constructor() {
        this.app = express();
        this.setConfig();
        this.setRoutes();

        // Initialize default decks in Postgres (if missing) and warm Redis cache
        (async () => {
            try {
                await DeckPersistence.initializeDefaultDecks();
            } catch (error) {
                console.error('Failed to initialize default decks:', error);
            }
            try {
                await DeckService.preloadDefaultDecksToRedis();
            } catch (error) {
                console.error('Failed to preload default decks into Redis:', error);
            }
        })();
    }

    public getApp() {
        return this.app;
    }

    private setConfig() {
        // Middlewares que usa express

        this.app.use(express.json());

        this.app.use(cookieParser());

        this.app.use(
            cors({
                origin: Environment.clientUrl,
                credentials: true,
            })
        );

        this.app.use(
            session({
                // Manejo de session
                secret: Environment.jwtSecret,
                resave: false,
                saveUninitialized: false,
                cookie: {
                    secure: Environment.https,
                    httpOnly: true,
                    maxAge: 24 * 60 * 60 * 1000, // Cookies duran 24 hs
                },
            })
        );
        // this.app.set('trust proxy', true); prender para deployment, ponerlo ya que ALB sirve http al service

        // Configure Passport
        PassportConfig.configure(this.app);
    }

    private setRoutes() {
        this.app.use('/api/auth', googleAuthController.router);

        this.app.use('/api/game-room', gameRoomController.router);

        this.app.use('/api/deck', deckController.router);

        this.app.get('/health', (req, res) => {
            res.status(StatusCodes.OK).send();
        });

        // General exception handling (debe ser el último middleware)
        this.app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
            ExceptionHandlerMiddleware(err, req, res, next);
        });
    }
}

const appInstance = new App();
export default appInstance;
