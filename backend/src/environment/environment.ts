import { config } from 'dotenv';

config(); // Cargamos el .env

const Environment = {
    port: process.env.PORT || 3000,
    clientUrl: process.env.CLIENT_URL,
    jwtSecret: process.env.JWT_SECRET || 'default_secret',
    logLevel: process.env.LOG_LEVEL || 'info',
    https: process.env.NODE_ENV === 'production',
    testing: process.env.NODE_ENV === 'production',
    googleAuth: {
        clientId: process.env.GOOGLE_CLIENT_ID || '',
        clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    },
    gemini: {
        apiKey: process.env.GEMINI_API_KEY || '',
    },
    postgres: {
        host: process.env.PG_HOST || '',
        port: parseInt(process.env.PG_PORT || '5432'),
        db_name: process.env.PG_DB_NAME || '',
        user: process.env.PG_USER || '',
        password: process.env.PG_PASSWORD || '',
        maxClients: parseInt(process.env.PG_MAX_CLIENTS || '20'),
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 2000,
    },
    redis: {
        host: process.env.REDIS_HOST || '127.0.0.1',
        port: parseInt(process.env.REDIS_PORT || '6379'),
    },
};

export default Environment;
