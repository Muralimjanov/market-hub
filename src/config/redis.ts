import { createClient, RedisClientType } from 'redis';
import config from './env';
import logger from '../utils/logger';

let redisClient: RedisClientType | null = null;

export const connectRedis = async (): Promise<RedisClientType> => {
    try {
        redisClient = createClient({
            url: config.redis.url,
        });

        redisClient.on('error', (err) => {
            logger.error('Redis Client Error:', err);
        });

        redisClient.on('connect', () => {
            logger.info('✅ Redis connected successfully');
        });

        await redisClient.connect();
        return redisClient;
    } catch (error) {
        logger.error('❌ Unable to connect to Redis:', error);
        throw error;
    }
};

export const getRedisClient = (): RedisClientType => {
    if (!redisClient) {
        throw new Error('Redis client not initialized. Call connectRedis() first');
    }
    return redisClient;
};

export default { connectRedis, getRedisClient };