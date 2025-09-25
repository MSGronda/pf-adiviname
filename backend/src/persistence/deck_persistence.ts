import redis from '../database/redis_client';
import { PostgresDatabaseManager } from '../database/postgres_db_manager';
import { InvalidDeckException } from '../exceptions/deck_exceptions';
import { Deck } from '../models/cards';

const DECK_PREFIX = 'deck';

export class DeckPersistence {
    private static generateDeckKey(id: number) {
        return `${DECK_PREFIX}:${id}`;
    }

    // PostgreSQL methods for permanent storage
    public static async getDeck(id: number): Promise<Deck> {
        const db = PostgresDatabaseManager.getInstance();
        const result = await db.query(
            'SELECT * FROM decks WHERE id = $1',
            [id]
        );

        if (result.rows.length === 0) {
            throw new InvalidDeckException();
        }

        const row = result.rows[0];
        return this.mapRowToDeck(row);
    }

    public static async getAllDecks(): Promise<Deck[]> {
        const db = PostgresDatabaseManager.getInstance();
        const result = await db.query(
            'SELECT * FROM decks ORDER BY is_default DESC, id DESC'
        );

        return result.rows.map(row => this.mapRowToDeck(row));
    }

    public static async getDecksByUser(userId: number): Promise<Deck[]> {
        const db = PostgresDatabaseManager.getInstance();
        const result = await db.query(
            'SELECT * FROM decks WHERE owner_id = $1 ORDER BY id DESC',
            [userId]
        );

        return result.rows.map(row => this.mapRowToDeck(row));
    }

    public static async getDefaultDecks(): Promise<Deck[]> {
        const db = PostgresDatabaseManager.getInstance();
        const result = await db.query(
            'SELECT * FROM decks WHERE is_default = true ORDER BY id ASC'
        );

        return result.rows.map(row => this.mapRowToDeck(row));
    }

    public static async insertDeck(deck: Deck, ownerId?: number): Promise<Deck> {
        const db = PostgresDatabaseManager.getInstance();
        const result = await db.query(
            `INSERT INTO decks (title, theme, cards, hints, owner_id, is_default) 
             VALUES ($1, $2, $3, $4, $5, $6) 
             RETURNING *`,
            [
                deck.title,
                deck.theme,
                JSON.stringify(deck.cards),
                JSON.stringify(deck.hints),
                ownerId || null,
                ownerId ? false : true // Default decks have no owner
            ]
        );

        return this.mapRowToDeck(result.rows[0]);
    }


    public static async deleteDeck(id: number, ownerId?: number): Promise<void> {
        const db = PostgresDatabaseManager.getInstance();
        
        // Verify ownership if ownerId is provided
        if (ownerId) {
            const existingDeck = await this.getDeck(id);
            if (existingDeck.ownerId !== ownerId) {
                throw new InvalidDeckException('You can only delete your own decks');
            }
        }

        const result = await db.query(
            'DELETE FROM decks WHERE id = $1',
            [id]
        );

        if (result.rowCount === 0) {
            throw new InvalidDeckException();
        }
    }

    private static mapRowToDeck(row: any): Deck {
        return {
            id: row.id,
            title: row.title,
            theme: row.theme,
            cards: row.cards,
            hints: row.hints,
            ownerId: row.owner_id,
            isDefault: row.is_default
        };
    }

    // Redis methods for active room decks
    public static async storeDeckInRedis(deck: Deck): Promise<void> {
        await redis.set(this.generateDeckKey(deck.id), JSON.stringify(deck));
    }

    public static async getDeckFromRedis(id: number): Promise<Deck | null> {
        const resp = await redis.get(this.generateDeckKey(id));
        if (!resp) {
            return null;
        }
        return JSON.parse(resp) as Deck;
    }

    public static async removeDeckFromRedis(id: number): Promise<void> {
        await redis.del(this.generateDeckKey(id));
    }

    public static async initializeDefaultDecks() {
        // Wait for database to be ready with multiple retries
        for (let attempt = 1; attempt <= 5; attempt++) {
            try {
                // Check if default decks already exist
                const existingDecks = await this.getDefaultDecks();
                if (existingDecks.length > 0) {
                    console.log('Default decks already exist, skipping initialization');
                    return; // Default decks already exist
                }
                break; // Success, exit retry loop
            } catch (error: any) {
                if (error.code === '42P01') { // relation does not exist
                    console.log(`Attempt ${attempt}/5: Deck table not ready yet, waiting...`);
                    if (attempt === 5) {
                        console.error('Failed to initialize default decks after 5 attempts:', error);
                        return; // Don't crash the app, just skip initialization
                    }
                    await new Promise(resolve => setTimeout(resolve, 2000 * attempt)); // Exponential backoff
                } else {
                    console.error('Failed to initialize default decks:', error);
                    return; // Don't crash the app, just skip initialization
                }
            }
        }

        const decks: Deck[] = [
            {
                id: 1,
                title: 'Test deck 1',
                theme: 'General',
                cards: [
                    'Mike Tyson',
                    'Time',
                    'Pancake',
                    'Halloween',
                    'Youth',
                    'Donut',
                    'Herb garden',
                    'Rose',
                    'Flash light',
                    'Pirate',
                    'Gasoline',
                    'Earthworm',
                    'Skateboard',
                    'Chewing gum',
                    'Duck tape',
                    'Army',
                ],
                hints: [
                    { hint1: 'Underrated', hint2: 'Overrated' },
                    { hint1: 'Cold', hint2: 'Hot' },
                    { hint1: 'Sun', hint2: 'Moon' },
                    { hint1: 'Car', hint2: 'Walk' },
                    { hint1: 'White', hint2: 'Black' },
                ],
            },
            {
                id: 2,
                title: 'Animals & Nature',
                theme: 'Nature',
                cards: [
                    'Lion',
                    'Butterfly',
                    'Ocean',
                    'Mountain',
                    'Eagle',
                    'Rabbit',
                    'Forest',
                    'Desert',
                    'Dolphin',
                    'Tiger',
                    'River',
                    'Volcano',
                    'Penguin',
                    'Snake',
                    'Jungle',
                    'Glacier',
                ],
                hints: [
                    { hint1: 'Predator', hint2: 'Prey' },
                    { hint1: 'Land', hint2: 'Water' },
                    { hint1: 'Fast', hint2: 'Slow' },
                    { hint1: 'Big', hint2: 'Small' },
                    { hint1: 'Dangerous', hint2: 'Safe' },
                ],
            },
            {
                id: 3,
                title: 'Food & Cooking',
                theme: 'Culinary',
                cards: [
                    'Pizza',
                    'Sushi',
                    'Chocolate',
                    'Coffee',
                    'Burger',
                    'Pasta',
                    'Ice cream',
                    'Salad',
                    'Steak',
                    'Soup',
                    'Bread',
                    'Cheese',
                    'Apple',
                    'Banana',
                    'Chicken',
                    'Fish',
                ],
                hints: [
                    { hint1: 'Sweet', hint2: 'Salty' },
                    { hint1: 'Healthy', hint2: 'Junk food' },
                    { hint1: 'Hot', hint2: 'Cold' },
                    { hint1: 'Liquid', hint2: 'Solid' },
                    { hint1: 'Breakfast', hint2: 'Dinner' },
                ],
            },
            {
                id: 4,
                title: 'Technology & Gadgets',
                theme: 'Tech',
                cards: [
                    'Smartphone',
                    'Laptop',
                    'Robot',
                    'Internet',
                    'Camera',
                    'Headphones',
                    'Drone',
                    'GPS',
                    'Tablet',
                    'Smartwatch',
                    'VR headset',
                    'Bluetooth',
                    'WiFi',
                    'USB',
                    'Battery',
                    'Charger',
                ],
                hints: [
                    { hint1: 'Old', hint2: 'New' },
                    { hint1: 'Wired', hint2: 'Wireless' },
                    { hint1: 'Portable', hint2: 'Stationary' },
                    { hint1: 'Expensive', hint2: 'Cheap' },
                    { hint1: 'Simple', hint2: 'Complex' },
                ],
            },
            {
                id: 5,
                title: 'Sports & Activities',
                theme: 'Sports',
                cards: [
                    'Football',
                    'Basketball',
                    'Tennis',
                    'Swimming',
                    'Running',
                    'Cycling',
                    'Golf',
                    'Baseball',
                    'Soccer',
                    'Volleyball',
                    'Boxing',
                    'Skiing',
                    'Surfing',
                    'Climbing',
                    'Yoga',
                    'Dancing',
                ],
                hints: [
                    { hint1: 'Team', hint2: 'Individual' },
                    { hint1: 'Indoor', hint2: 'Outdoor' },
                    { hint1: 'Summer', hint2: 'Winter' },
                    { hint1: 'Easy', hint2: 'Hard' },
                    { hint1: 'Popular', hint2: 'Niche' },
                ],
            },
            {
                id: 6,
                title: 'Movies & Entertainment',
                theme: 'Entertainment',
                cards: [
                    'Action',
                    'Comedy',
                    'Horror',
                    'Romance',
                    'Thriller',
                    'Drama',
                    'Animation',
                    'Documentary',
                    'Superhero',
                    'Musical',
                    'Western',
                    'Sci-fi',
                    'Fantasy',
                    'Mystery',
                    'Adventure',
                    'Biography',
                ],
                hints: [
                    { hint1: 'Funny', hint2: 'Serious' },
                    { hint1: 'Old', hint2: 'Modern' },
                    { hint1: 'Popular', hint2: 'Cult classic' },
                    { hint1: 'Short', hint2: 'Long' },
                    { hint1: 'Kids', hint2: 'Adults' },
                ],
            },
            {
                id: 7,
                title: 'Travel & Places',
                theme: 'Geography',
                cards: [
                    'Paris',
                    'Tokyo',
                    'New York',
                    'London',
                    'Beach',
                    'Museum',
                    'Hotel',
                    'Airport',
                    'Restaurant',
                    'Park',
                    'Castle',
                    'Bridge',
                    'Market',
                    'Temple',
                    'Stadium',
                    'Harbor',
                ],
                hints: [
                    { hint1: 'Europe', hint2: 'Asia' },
                    { hint1: 'City', hint2: 'Nature' },
                    { hint1: 'Historic', hint2: 'Modern' },
                    { hint1: 'Expensive', hint2: 'Budget' },
                    { hint1: 'Tourist trap', hint2: 'Hidden gem' },
                ],
            },
            {
                id: 8,
                title: 'Music & Arts',
                theme: 'Creative',
                cards: [
                    'Guitar',
                    'Piano',
                    'Drums',
                    'Violin',
                    'Painting',
                    'Sculpture',
                    'Photography',
                    'Dance',
                    'Opera',
                    'Jazz',
                    'Rock',
                    'Classical',
                    'Theater',
                    'Poetry',
                    'Novel',
                    'Gallery',
                ],
                hints: [
                    { hint1: 'Loud', hint2: 'Quiet' },
                    { hint1: 'Traditional', hint2: 'Modern' },
                    { hint1: 'Solo', hint2: 'Group' },
                    { hint1: 'Visual', hint2: 'Audio' },
                    { hint1: 'Amateur', hint2: 'Professional' },
                ],
            },
            {
                id: 9,
                title: 'Science & Space',
                theme: 'Science',
                cards: [
                    'Telescope',
                    'Microscope',
                    'DNA',
                    'Atom',
                    'Planet',
                    'Galaxy',
                    'Black hole',
                    'Comet',
                    'Laboratory',
                    'Experiment',
                    'Theory',
                    'Discovery',
                    'Rocket',
                    'Satellite',
                    'Astronaut',
                    'Mars',
                ],
                hints: [
                    { hint1: 'Big', hint2: 'Small' },
                    { hint1: 'Known', hint2: 'Unknown' },
                    { hint1: 'Earth', hint2: 'Space' },
                    { hint1: 'Theory', hint2: 'Fact' },
                    { hint1: 'Past', hint2: 'Future' },
                ],
            },
            {
                id: 10,
                title: 'History & Culture',
                theme: 'Historical',
                cards: [
                    'Pyramid',
                    'Colosseum',
                    'Samurai',
                    'Viking',
                    'Renaissance',
                    'Revolution',
                    'Empire',
                    'Dynasty',
                    'Pharaoh',
                    'Knight',
                    'Castle',
                    'Monastery',
                    'Artifact',
                    'Civilization',
                    'War',
                    'Peace',
                ],
                hints: [
                    { hint1: 'Ancient', hint2: 'Medieval' },
                    { hint1: 'East', hint2: 'West' },
                    { hint1: 'War', hint2: 'Peace' },
                    { hint1: 'Rise', hint2: 'Fall' },
                    { hint1: 'Fact', hint2: 'Legend' },
                ],
            },
            {
                id: 11,
                title: 'Everyday Objects',
                theme: 'Daily Life',
                cards: [
                    'Keys',
                    'Wallet',
                    'Phone',
                    'Watch',
                    'Glasses',
                    'Umbrella',
                    'Backpack',
                    'Shoes',
                    'Book',
                    'Pen',
                    'Cup',
                    'Plate',
                    'Mirror',
                    'Towel',
                    'Pillow',
                    'Blanket',
                ],
                hints: [
                    { hint1: 'Essential', hint2: 'Optional' },
                    { hint1: 'Morning', hint2: 'Evening' },
                    { hint1: 'Indoor', hint2: 'Outdoor' },
                    { hint1: 'Personal', hint2: 'Shared' },
                    { hint1: 'Durable', hint2: 'Fragile' },
                ],
            },
        ];

        // Insert all default decks into PostgreSQL
        await Promise.all(decks.map(async d => this.insertDeck(d))); // No ownerId for default decks
    }

    public static async storeTemporaryDeckInRoom(roomCode: string, deck: Deck) {
        const roomMetaKey = `room:${roomCode}:meta`;
        return await redis.hset(roomMetaKey, 'tempDeck', JSON.stringify(deck));
    }

    public static async getTemporaryDeckFromRoom(roomCode: string): Promise<Deck | null> {
        const roomMetaKey = `room:${roomCode}:meta`;
        const tempDeckJson = await redis.hget(roomMetaKey, 'tempDeck');
        
        if (!tempDeckJson) {
            return null;
        }
        
        return JSON.parse(tempDeckJson);
    }

    public static async clearTemporaryDeckFromRoom(roomCode: string) {
        const roomMetaKey = `room:${roomCode}:meta`;
        return await redis.hdel(roomMetaKey, 'tempDeck');
    }

    public static async getNextDeckIdAtomic(): Promise<number> {
        // Use Redis INCR for atomic counter
        const counterKey = 'deck_counter';
        return await redis.incr(counterKey);
    }
}
