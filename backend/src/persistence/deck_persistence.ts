import redis from '../database/redis_client';
import { InvalidDeckException } from '../exceptions/deck_exceptions';
import { Deck } from '../models/cards';

const DECK_PREFIX = 'deck';

export class DeckPersistence {
    private static generateDeckKey(id: number) {
        return `${DECK_PREFIX}:${id}`;
    }

    public static async getDeck(id: number): Promise<Deck> {
        const resp = await redis.get(this.generateDeckKey(id));

        if (!resp) {
            throw new InvalidDeckException();
        }

        return JSON.parse(resp) as Deck;
    }

    public static async getAllDecks(): Promise<Deck[]> {
        const keys = await redis.keys(`${DECK_PREFIX}:*`);

        if (keys.length === 0) {
            return [];
        }

        const values = await redis.mget(keys);
        const decks: Deck[] = [];

        for (const value of values) {
            if (value) {
                decks.push(JSON.parse(value) as Deck);
            }
        }

        return decks;
    }

    public static async insertDeck(deck: Deck) {
        return await redis.set(this.generateDeckKey(deck.id), JSON.stringify(deck));
    }

    public static async generateTestDecks() {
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

        await Promise.all(decks.map(async d => this.insertDeck(d)));
    }
}
