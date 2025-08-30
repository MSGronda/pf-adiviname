import { Request, Response, Router } from 'express';
import authenticateToken from '../middlewares/auth_token_middleware';
import { User } from '../models/users';
import { gameRoomService } from '../services/game_room_service';

export class GameRoomController {
    public router: Router = Router();

    constructor() {
        this.init();
    }

    public init(): void {
        this.router.post(
            '/',
            authenticateToken, // Tiene que ser un usuario autenticado para hacer esto.
            async (req: Request, res: Response) => {
                // Extraemos el user data directamente del token
                const creator = req.user as User;
                const { deckId } = req.body;

                // Validate deckId
                if (!deckId || isNaN(Number(deckId))) {
                    res.status(400).json({
                        error: 'invalid_deck',
                        error_description: 'Deck ID is required and must be a number',
                    });
                    return;
                }

                // Crea un token para que el admin se pueda conectar al ws
                const { code, token } = await gameRoomService.createRoom(
                    creator.username,
                    Number(deckId)
                );

                res.status(201).json({ code, token });
            }
        );

        this.router.get('/:code', async (req: Request, res: Response) => {
            const { code } = req.params;

            const roomInfo = await gameRoomService.getRoom(code);

            res.status(200).json({ roomInfo });
        });

        this.router.post('/:code/players', async (req: Request, res: Response) => {
            const { code } = req.params;
            const { nickname } = req.body;

            const { token } = await gameRoomService.joinRoom(code, nickname);

            res.status(200).json({
                message: 'Successfully joined room',
                token,
            });
        });
    }
}

export const gameRoomController = new GameRoomController();
