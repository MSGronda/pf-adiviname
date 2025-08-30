import Redis from 'ioredis';
import Environment from "../environment/environment";
import logger from '../logger/logger';

export class RedisClient {
    private static instance: RedisClient;
    private client: Redis;
    private logger = logger.child({ label: this.constructor.name });

    private constructor() {
        this.client = new Redis({
            host: Environment.redis.host,
            port: Environment.redis.port,
        });

        this.client.on('connect', () => {
            this.logger.info('Redis connected');
        });

        this.client.on('error', (err) => {
            this.logger.error('Redis error', err);
        });
    }

    public static getInstance(): RedisClient {
        if (!RedisClient.instance) {
            RedisClient.instance = new RedisClient();
        }
        return RedisClient.instance;
    }

    public getClient(): Redis {
        return this.client;
    }

    public async close(): Promise<void> {
        await this.client.quit();
    }
}

export default RedisClient.getInstance().getClient();
