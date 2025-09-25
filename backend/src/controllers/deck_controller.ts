import { Request, Response, Router } from 'express';
import { InvalidDeckException } from '../exceptions/deck_exceptions';
import { GeminiApiException } from '../exceptions/gemini_exceptions';
import { DeckService } from '../services/deck_service';
import authenticateToken from '../middlewares/auth_token_middleware';
import { User } from '../models/users';
import { Deck } from '../models/cards';

export class DeckController {
    public router: Router = Router();

    constructor() {
        this.init();
    }

    // Convert backend Deck to frontend DTO format (excludes sensitive fields)
    private deckToDTO(deck: Deck) {
        return {
            id: deck.id,
            title: deck.title,
            theme: deck.theme,
            cards: deck.cards,
            hints: deck.hints,
            isDefault: deck.isDefault
        };
    }

    public init(): void {
        // Get all decks (default + user's decks if authenticated)
        this.router.get('/', authenticateToken, async (req: Request, res: Response) => {
            const user = req.user as User;
            const defaultDecks = await DeckService.getDefaultDecks();
            const userDecks = await DeckService.getDecksByUser(user.id);
            
            const allDecks = [...defaultDecks, ...userDecks];
            const deckDTOs = allDecks.map(deck => this.deckToDTO(deck));
            res.status(200).json({ decks: deckDTOs });
        });

        // Get only default decks (public endpoint)
        this.router.get('/default', async (req: Request, res: Response) => {
            const decks = await DeckService.getDefaultDecks();
            const deckDTOs = decks.map(deck => this.deckToDTO(deck));
            res.status(200).json({ decks: deckDTOs });
        });

        // Get user's decks only
        this.router.get('/my-decks', authenticateToken, async (req: Request, res: Response) => {
            const user = req.user as User;
            const decks = await DeckService.getDecksByUser(user.id);
            const deckDTOs = decks.map(deck => this.deckToDTO(deck));
            res.status(200).json({ decks: deckDTOs });
        });

        this.router.get('/:code', async (req: Request, res: Response) => {
            const { code } = req.params;

            if (isNaN(Number(code))) {
                throw new InvalidDeckException('Code must be a number');
            }

            const deck = await DeckService.getDeck(parseInt(code, 10));
            const deckDTO = this.deckToDTO(deck);

            res.status(200).json({ deck: deckDTO });
        });

        // Generate a new deck with Gemini
        this.router.post('/generate', authenticateToken, async (req: Request, res: Response) => {
            const { theme } = req.body;

            if (!theme || typeof theme !== 'string' || theme.trim().length === 0) {
                res.status(400).json({
                    error: 'invalid_theme',
                    error_description: 'Theme is required and must be a non-empty string',
                });
                return;
            }

            try {
                const deck = await DeckService.generateDeck(theme.trim());
            const deckDTO = this.deckToDTO(deck);
            res.status(200).json({ deck: deckDTO });
            } catch (error: any) {
                if (error instanceof GeminiApiException) {
                    res.status(error.httpStatus).json({
                        error: error.additionalFields.error,
                        error_description: error.message,
                    });
                } else {
                    res.status(500).json({
                        error: 'generation_failed',
                        error_description: error.message || 'Failed to generate deck',
                    });
                }
            }
        });

        // Save a generated deck to permanent storage
        this.router.post('/save', authenticateToken, async (req: Request, res: Response) => {
            const user = req.user as User;
            const { deck } = req.body;

            if (!deck || !deck.theme || !deck.cards || !deck.hints) {
                res.status(400).json({
                    error: 'invalid_deck',
                    error_description: 'Deck data is required with theme, cards, and hints',
                });
                return;
            }

            try {
                const savedDeck = await DeckService.saveDeck(deck, user.id);
                const deckDTO = this.deckToDTO(savedDeck);
                res.status(201).json({ deck: deckDTO });
            } catch (error: any) {
                res.status(500).json({
                    error: 'save_failed',
                    error_description: error.message || 'Failed to save deck',
                });
            }
        });


        // Delete a user's deck
        this.router.delete('/:id', authenticateToken, async (req: Request, res: Response) => {
            const user = req.user as User;
            const { id } = req.params;

            if (isNaN(Number(id))) {
                res.status(400).json({
                    error: 'invalid_deck_id',
                    error_description: 'Deck ID must be a number',
                });
                return;
            }

            try {
                await DeckService.deleteDeck(parseInt(id, 10), user.id);
                res.status(204).send();
            } catch (error: any) {
                if (error instanceof InvalidDeckException) {
                    res.status(403).json({
                        error: 'access_denied',
                        error_description: error.message,
                    });
                } else {
                    res.status(500).json({
                        error: 'delete_failed',
                        error_description: error.message || 'Failed to delete deck',
                    });
                }
            }
        });
    }
}

export const deckController = new DeckController();
