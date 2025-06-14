import { Request, Response, Router } from 'express';
import { InvalidDeckException } from '../exceptions/deck_exceptions';
import { DeckService } from '../services/deck_service';

export class DeckController {
    public router: Router = Router()

    constructor() {
        this.init();
    }

    public init(): void {
        // Get all decks
        this.router.get('/', async (req: Request, res: Response) => {
            const decks = await DeckService.getAllDecks();
            res.status(200).json({ decks });
        });

        this.router.get('/:code', async (req: Request, res: Response) => {
            const { code } = req.params;
            
            if (isNaN(Number(code))) {
                throw new InvalidDeckException("Code must be a number");
            }

            const deck = await DeckService.getDeck(parseInt(code, 10));

            res.status(200).json({ deck });
        });
    }
}

export const deckController = new DeckController();