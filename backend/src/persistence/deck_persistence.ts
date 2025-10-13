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

    public static async isDefaultDeck(id: number): Promise<boolean> {
        const db = PostgresDatabaseManager.getInstance();
        const result = await db.query(
            'SELECT is_default FROM decks WHERE id = $1',
            [id]
        );
        if (result.rows.length === 0) {
            throw new InvalidDeckException();
        }
        return Boolean(result.rows[0].is_default);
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
                title: 'Mazo General',
                theme: 'General',
                cards: [
                    'Mike Tyson',
                    'Tiempo',
                    'Panqueque',
                    'Halloween',
                    'Juventud',
                    'Dona',
                    'Jardin',
                    'Rosa',
                    'Linterna',
                    'Pirata',
                    'Nafta',
                    'Lombriz',
                    'Monopatín',
                    'Chicle',
                    'Cinta adhesiva',
                    'Ejercito',
                ],
                hints: [
                    { hint1: 'Infravalorado', hint2: 'Sobrevalorado' },
                    { hint1: 'Frío', hint2: 'Caliente' },
                    { hint1: 'Sol', hint2: 'Luna' },
                    { hint1: 'Auto', hint2: 'Caminar' },
                    { hint1: 'Blanco', hint2: 'Negro' },
                ],
            },
            {
                id: 2,
                title: 'Animales & Naturaleza',
                theme: 'Naturaleza',
                cards: [
                    'Leon',
                    'Mariposa',
                    'Océano',
                    'Montaña',
                    'Aguila',
                    'Liebre',
                    'Bosque',
                    'Desierto',
                    'Delfín',
                    'Tigre',
                    'Río',
                    'Volcan',
                    'Pingüino',
                    'Serpiente',
                    'Jungla',
                    'Glaciar',
                ],
                hints: [
                    { hint1: 'Depredador', hint2: 'Presa' },
                    { hint1: 'Tierra', hint2: 'Agua' },
                    { hint1: 'Rapido', hint2: 'Lento' },
                    { hint1: 'Grande', hint2: 'Chico' },
                    { hint1: 'Peligroso ', hint2: 'Inofensivo' },
                ],
            },
            {
                id: 3,
                title: 'Comida y Cocina',
                theme: 'Culinario',
                cards: [
                    'Pizza',
                    'Sushi',
                    'Chocolate',
                    'Café',
                    'Hamburguesa',
                    'Pasta',
                    'Helado',
                    'Ensalada',
                    'Carne',
                    'Sopa',
                    'Pan',
                    'Queso',
                    'Manzana',
                    'Banana',
                    'Pollo',
                    'Pescado',
                ],
                hints: [
                    { hint1: 'Dulce', hint2: 'Salado' },
                    { hint1: 'Saludable', hint2: 'Comida chatarra' },
                    { hint1: 'Caliente', hint2: 'Frío' },
                    { hint1: 'Líquido', hint2: 'Sólido' },
                    { hint1: 'Desayuno', hint2: 'Cena' },
                ],
            },
            {
                id: 4,
                title: 'Tecnología y Gadgets',
                theme: 'Tecnología',
                cards: [
                    'Celular',
                    'Laptop',
                    'Robot',
                    'Internet',
                    'Cámara',
                    'Auriculares',
                    'Dron',
                    'GPS',
                    'Tablet',
                    'Reloj inteligente',
                    'Visor de realidad virtual',
                    'Bluetooth',
                    'WiFi',
                    'USB',
                    'Batería',
                    'Cargador',
                ],
                hints: [
                    { hint1: 'Antiguo', hint2: 'Nuevo' },
                    { hint1: 'Con cable', hint2: 'Inalámbrico' },
                    { hint1: 'Portátil', hint2: 'Estacionario' },
                    { hint1: 'Caro', hint2: 'Barato' },
                    { hint1: 'Simple', hint2: 'Complejo' },
                ],
            },
            {
                id: 5,
                title: 'Deportes y Actividades',
                theme: 'Deportes',
                cards: [
                    'Fútbol americano',
                    'Básquet',
                    'Tenis',
                    'Natación',
                    'Correr',
                    'Ciclismo',
                    'Golf',
                    'Béisbol',
                    'Fútbol',
                    'Vóley',
                    'Boxeo',
                    'Esquí',
                    'Surf',
                    'Escalada',
                    'Yoga',
                    'Baile',
                ],
                hints: [
                    { hint1: 'En equipo', hint2: 'Individual' },
                    { hint1: 'Interior', hint2: 'Exterior' },
                    { hint1: 'Verano', hint2: 'Invierno' },
                    { hint1: 'Fácil', hint2: 'Difícil' },
                    { hint1: 'Popular', hint2: 'De nicho' },
                ],
            },
            {
                id: 6,
                title: 'Cine y Entretenimiento',
                theme: 'Entretenimiento',
                cards: [
                    'Acción',
                    'Comedia',
                    'Terror',
                    'Romance',
                    'Suspenso',
                    'Drama',
                    'Animación',
                    'Documental',
                    'Superhéroes',
                    'Musical',
                    'Western',
                    'Ciencia ficción',
                    'Fantasía',
                    'Misterio',
                    'Aventura',
                    'Biografía',
                ],
                hints: [
                    { hint1: 'Divertido', hint2: 'Serio' },
                    { hint1: 'Antiguo', hint2: 'Moderno' },
                    { hint1: 'Popular', hint2: 'Nicho' },
                    { hint1: 'Corto', hint2: 'Largo' },
                    { hint1: 'Para niños', hint2: 'Para adultos' },
                ],
            },
            {
                id: 7,
                title: 'Viajes y Lugares',
                theme: 'Geografía',
                cards: [
                    'París',
                    'Tokio',
                    'Nueva York',
                    'Londres',
                    'Playa',
                    'Museo',
                    'Hotel',
                    'Aeropuerto',
                    'Restaurante',
                    'Parque',
                    'Castillo',
                    'Puente',
                    'Mercado',
                    'Templo',
                    'Estadio',
                    'Puerto',
                ],
                hints: [
                    { hint1: 'Europa', hint2: 'Asia' },
                    { hint1: 'Ciudad', hint2: 'Naturaleza' },
                    { hint1: 'Histórico', hint2: 'Moderno' },
                    { hint1: 'Caro', hint2: 'Económico' },
                    { hint1: 'Turístico', hint2: 'Joya oculta' },
                ],
            },
            {
                id: 8,
                title: 'Música y Artes',
                theme: 'Creativo',
                cards: [
                    'Guitarra',
                    'Piano',
                    'Batería',
                    'Violín',
                    'Pintura',
                    'Escultura',
                    'Fotografía',
                    'Danza',
                    'Ópera',
                    'Jazz',
                    'Rock',
                    'Clásica',
                    'Teatro',
                    'Poesía',
                    'Novela',
                    'Galería',
                ],
                hints: [
                    { hint1: 'Ruidoso', hint2: 'Silencioso' },
                    { hint1: 'Tradicional', hint2: 'Moderno' },
                    { hint1: 'Solista', hint2: 'En grupo' },
                    { hint1: 'Visual', hint2: 'Auditivo' },
                    { hint1: 'Aficionado', hint2: 'Profesional' },
                ],
            },
            {
                id: 9,
                title: 'Ciencia y Espacio',
                theme: 'Ciencia',
                cards: [
                    'Telescopio',
                    'Microscopio',
                    'ADN',
                    'Átomo',
                    'Planeta',
                    'Galaxia',
                    'Agujero negro',
                    'Cometa',
                    'Laboratorio',
                    'Experimento',
                    'Teoría',
                    'Descubrimiento',
                    'Cohete',
                    'Satélite',
                    'Astronauta',
                    'Marte',
                ],
                hints: [
                    { hint1: 'Grande', hint2: 'Pequeño' },
                    { hint1: 'Conocido', hint2: 'Desconocido' },
                    { hint1: 'Tierra', hint2: 'Espacio' },
                    { hint1: 'Teoría', hint2: 'Hecho' },
                    { hint1: 'Pasado', hint2: 'Futuro' },
                ],
            },
            {
                id: 10,
                title: 'Historia y Cultura',
                theme: 'Histórico',
                cards: [
                    'Pirámide',
                    'Coliseo',
                    'Samurái',
                    'Vikingo',
                    'Renacimiento',
                    'Revolución',
                    'Imperio',
                    'Dinastía',
                    'Faraón',
                    'Caballero',
                    'Castillo',
                    'Monasterio',
                    'Artefacto',
                    'Civilización',
                    'Guerra',
                    'Paz',
                ],
                hints: [
                    { hint1: 'Antiguo', hint2: 'Medieval' },
                    { hint1: 'Oriente', hint2: 'Occidente' },
                    { hint1: 'Conflicto', hint2: 'Tranquilidad' },
                    { hint1: 'Ascenso', hint2: 'Caída' },
                    { hint1: 'Hecho', hint2: 'Leyenda' },
                ],
            },
            {
                id: 11,
                title: 'Objetos Cotidianos',
                theme: 'Vida diaria',
                cards: [
                    'Llaves',
                    'Billetera',
                    'Teléfono',
                    'Reloj',
                    'Anteojos',
                    'Paraguas',
                    'Mochila',
                    'Zapatos',
                    'Libro',
                    'Lápiz',
                    'Taza',
                    'Plato',
                    'Espejo',
                    'Toalla',
                    'Almohada',
                    'Manta',
                ],
                hints: [
                    { hint1: 'Esencial', hint2: 'Opcional' },
                    { hint1: 'Mañana', hint2: 'Noche' },
                    { hint1: 'Interior', hint2: 'Exterior' },
                    { hint1: 'Personal', hint2: 'Compartido' },
                    { hint1: 'Duradero', hint2: 'Frágil' },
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
