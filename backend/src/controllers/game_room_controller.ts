import { Request, Response, Router } from 'express';
import authenticateToken from '../middlewares/auth_token_middleware';
import { User } from '../models/users';
import { gameRoomService } from '../services/game_room_service';
import { DeckService } from '../services/deck_service';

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
                const { deckId, tempDeck } = req.body;

                // Validate that either deckId or tempDeck is provided
                if (!deckId && !tempDeck) {
                    res.status(400).json({
                        error: 'invalid_deck',
                        error_description: 'Either deckId or tempDeck is required',
                    });
                    return;
                }

                if (deckId && tempDeck) {
                    res.status(400).json({
                        error: 'invalid_deck',
                        error_description: 'Cannot provide both deckId and tempDeck',
                    });
                    return;
                }

                let finalDeckId: number;

                if (deckId) {
                    // Use existing deck
                    if (isNaN(Number(deckId))) {
                        res.status(400).json({
                            error: 'invalid_deck',
                            error_description: 'Deck ID must be a number',
                        });
                        return;
                    }
                    finalDeckId = Number(deckId);
                } else {
                    // Save temporary deck and get its ID
                    try {
                        const savedDeck = await DeckService.saveDeck(tempDeck, creator.id);
                        finalDeckId = savedDeck.id;
                    } catch (error: any) {
                        res.status(500).json({
                            error: 'save_deck_failed',
                            error_description: error.message || 'Failed to save temporary deck',
                        });
                        return;
                    }
                }

                // Crea un token para que el admin se pueda conectar al ws
                const { code, token } = await gameRoomService.createRoom(
                    creator.username,
                    finalDeckId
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
