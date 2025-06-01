import { Router, Request, Response } from 'express';
import {gameRoomService} from "../services/game_room_service";
import authenticateToken from '../middlewares/auth_token_middleware';
import { User } from '../models/users';

export class GameRoomController {
    public router: Router = Router()

    constructor() {
        this.init();
    }

    public init(): void {

        this.router.post('/', 
            authenticateToken,      // Tiene que ser un usuario autenticado para hacer esto.
            async (req: Request, res: Response) => {
            
            // Extraemos el user data directamente del token
            const creator = req.user as User;

            const roomCode = await gameRoomService.createRoom(creator.username);

            res.status(201).json({ roomCode });

        });

        this.router.get('/:code', async (req: Request, res: Response) => {
            const { code } = req.params;

            const roomInfo = await gameRoomService.getRoom(code);

            res.status(200).json({ roomInfo });
        })

        this.router.post('/:code/players', async (req: Request, res: Response) => {
            const { code } = req.params;
            const { nickname } = req.body;
 
            await gameRoomService.joinRoom(code, nickname);

            res.status(200).json({ message: "Successfully joined room" });
        });
    }
}

export const gameRoomController = new GameRoomController();
