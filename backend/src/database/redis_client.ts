import Redis from 'ioredis';
import Environment from "../environment/environment";


const redis = new Redis(Environment.redis.port); // defaults to localhost:6379

redis.on('connect', () => {
  console.log('✅ Redis connected');
});

redis.on('error', (err) => {
  console.error('❌ Redis error', err);
});

export default redis;
