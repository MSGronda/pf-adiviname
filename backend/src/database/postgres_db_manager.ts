import { Pool } from 'pg';
import Environment from '../environment/environment';
import logger from '../logger/logger';
import * as fs from 'fs';
import * as path from 'path';

export class PostgresDatabaseManager {
    // Maneja la conexiona a la DB de Postgres.
    // Todos los persistence que requieran comunicarse con la DB usan esto.

    private static instance: PostgresDatabaseManager; // Singleton
    private pool: Pool;
    private logger = logger.child({ label: this.constructor.name });

    private constructor() {
        this.pool = new Pool({
            user: Environment.postgres.user,
            host: Environment.postgres.host,
            database: Environment.postgres.db_name,
            password: Environment.postgres.password,
            port: Environment.postgres.port,
            max: Environment.postgres.maxClients,
            idleTimeoutMillis: Environment.postgres.idleTimeoutMillis,
            connectionTimeoutMillis: Environment.postgres.connectionTimeoutMillis,
            // ssl: { rejectUnauthorized: false } // Para el deployment, For RDS connection
        });

        // TODO: mejorar esto
        this.pool.on('error', err => {
            this.logger.error('Unexpected error on idle client', err);
        });

        // Inicializamos la DB si es que todavia no se hizo
        this.initializeSchema().catch(error => {
            this.logger.error('Failed to initialize schema:', error);
        });
    }

    public static getInstance(): PostgresDatabaseManager {
        if (!PostgresDatabaseManager.instance) {
            PostgresDatabaseManager.instance = new PostgresDatabaseManager();
        }
        return PostgresDatabaseManager.instance;
    }

    private async initializeSchema() {
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');

            // Read and execute the schema file
            const schemaPath = path.join(__dirname, 'schema.sql');
            const schema = fs.readFileSync(schemaPath, 'utf8');

            await client.query(schema);
            this.logger.info('Database schema initialized successfully');

            await client.query('COMMIT');
        } catch (error) {
            await client.query('ROLLBACK');
            this.logger.error('Failed to initialize schema:', error);
            throw error;
        } finally {
            client.release();
        }
    }

    public async query(text: string, params?: any[]) {
        const client = await this.pool.connect();
        try {
            return await client.query(text, params);
        } finally {
            client.release();
        }
    }

    public async getClient() {
        return await this.pool.connect();
    }

    public async close() {
        await this.pool.end();
    }
}
