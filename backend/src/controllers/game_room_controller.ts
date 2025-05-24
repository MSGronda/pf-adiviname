import { Router, Request, Response } from 'express';
import {gameRoomService} from "../services/game_room_service";

export class GameRoomController {
    public router: Router = Router()

    constructor() {
        this.init();
    }

    public init(): void {
        this.router.post('/create', async (req: Request, res: Response) => {
            const { creatorId, username } = req.body;
            try {
                const code = await gameRoomService.generateUniqueRoomCode();
                const roomCode = await gameRoomService.createRoom(code, creatorId, username);
                res.status(201).json({ roomCode });
            } catch (err: any) {
                res.status(400).json({ error: err.message });
            }
        });

        this.router.get('/validate', async (req: Request, res: Response) => {
            const code = req.query.code as string;

            if (!code) {
                res.sendStatus(400).json({ error: 'Missing room code' });
                return
            }

            try {
                await gameRoomService.validateRoom(code);
                res.sendStatus(200);
            } catch (err: any) {
                res.sendStatus(err.httpStatus).json({error: err.message})
            }
        })

        this.router.post('/join', async (req: Request, res: Response) => {
            const { code, playerId, nickname } = req.body;
            try {
                await gameRoomService.joinRoom(code, playerId, nickname);
                res.sendStatus(200);
            } catch (err: any) {
                res.status(err.httpStatus).json({ error: err.message }); 
            }
        });
    }
}

export const gameRoomController = new GameRoomController();
