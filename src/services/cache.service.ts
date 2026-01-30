import { getRedisClient } from '../config/redis';
import { CACHE_TTL } from '../utils/constants';
import logger from '../utils/logger';

const redis = getRedisClient();

export const get = async <T>(key: string): Promise<T | null> => {
    try {
        const data = await redis.get(key);
        return data ? JSON.parse(data) : null;
    } catch (error) {
        logger.error(`Cache get error for key ${key}:`, error);
        return null;
    }
};

export const set = async (key: string, value: any, ttl: number = CACHE_TTL.PRODUCT): Promise<void> => {
    try {
        await redis.setEx(key, ttl, JSON.stringify(value));
    } catch (error) {
        logger.error(`Cache set error for key ${key}:`, error);
    }
};

export const del = async (key: string): Promise<void> => {
    try {
        await redis.del(key);
    } catch (error) {
        logger.error(`Cache delete error for key ${key}:`, error);
    }
};

export const delPattern = async (pattern: string): Promise<void> => {
    try {
        const keys = await redis.keys(pattern);
        if (keys.length > 0) {
            await redis.del(keys);
        }
    } catch (error) {
        logger.error(`Cache delete pattern error for ${pattern}:`, error);
    }
};

export const exists = async (key: string): Promise<boolean> => {
    try {
        const result = await redis.exists(key);
        return result === 1;
    } catch (error) {
        logger.error(`Cache exists error for key ${key}:`, error);
        return false;
    }
};

export const increment = async (key: string): Promise<number> => {
    try {
        return await redis.incr(key);
    } catch (error) {
        logger.error(`Cache increment error for key ${key}:`, error);
        return 0;
    }
};

export const setExpiry = async (key: string, ttl: number): Promise<void> => {
    try {
        await redis.expire(key, ttl);
    } catch (error) {
        logger.error(`Cache set expiry error for key ${key}:`, error);
    }
};

// Cache keys generators
export const keys = {
    product: (id: number) => `product:${id}`,
    products: (page: number, filters: string) => `products:${page}:${filters}`,
    user: (id: number) => `user:${id}`,
    seller: (id: number) => `seller:${id}`,
    courier: (id: number) => `courier:${id}`,
    order: (id: number) => `order:${id}`,
    userOrders: (userId: number) => `user:${userId}:orders`,
    productsByCategory: (category: string, page: number) => `category:${category}:${page}`,
    saleProducts: (page: number) => `sale:products:${page}`,
    popularProducts: (limit: number) => `popular:products:${limit}`,
};