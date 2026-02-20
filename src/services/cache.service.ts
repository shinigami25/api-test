import { redis } from '../config/redis';

const CACHE_CONFIG = {
  PRODUCTS_LIST: 300,   // 5 minutes for listings
  PRODUCT_DETAIL: 600,  // 10 minutes for details
};

const CACHE_KEYS = {
  productsList: (db: string) => `products:list:${db}`,
  productDetail: (db: string, id: string) => `products:${db}:${id}`,
};

export const cacheService = {
  async get<T>(key: string): Promise<T | null> {
    const data = await redis.get(key);
    if (!data) return null;
    return JSON.parse(data) as T;
  },

  async set(key: string, data: unknown, ttl?: number): Promise<void> {
    const serialized = JSON.stringify(data);
    if (ttl) {
      await redis.setex(key, ttl, serialized);
    } else {
      await redis.set(key, serialized);
    }
  },

  async delete(key: string): Promise<void> {
    await redis.del(key);
  },

  async deletePattern(pattern: string): Promise<void> {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  },
};

export { CACHE_CONFIG, CACHE_KEYS };
