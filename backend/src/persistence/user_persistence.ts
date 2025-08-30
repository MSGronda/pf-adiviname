import { PostgresDatabaseManager } from '../database/postgres_db_manager';
import logger from '../logger/logger';
import { User } from '../models/users';

export class UserPersistence {
    private db: PostgresDatabaseManager;
    private logger = logger.child({ label: this.constructor.name });

    constructor() {
        this.db = PostgresDatabaseManager.getInstance();
    }

    public async getOrCreateUser(
        googleId: string,
        username: string,
        email: string,
        photoUrl: string
    ): Promise<User> {
        const result = await this.db.query(`SELECT * FROM users WHERE googleId = $1`, [googleId]);

        // Ya existe el usuario
        if (result.rows.length >= 1) {
            return result.rows[0] as User;
        }

        // No exite y lo creamos
        const insertResult = await this.db.query(
            `INSERT INTO users(googleId, username, email, photoUrl) VALUES ($1, $2, $3, $4) RETURNING *`,
            [googleId, username, email, photoUrl]
        );
        const newUser = insertResult.rows[0] as User;

        this.logger.info(
            `New user created. User(id = ${newUser.id}, googleId = ${newUser.googleId})`
        );

        return newUser;
    }
}

export const userPersistence = new UserPersistence();
