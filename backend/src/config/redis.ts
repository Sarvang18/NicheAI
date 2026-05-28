import { Redis } from '@upstash/redis';

export const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || '',
  token: process.env.UPSTASH_REDIS_REST_TOKEN || '',
});

export async function get(key: string): Promise<string | null> {
  try {
    const val = await redis.get(key);
    if (val === null || val === undefined) return null;
    if (typeof val === 'object') {
      return JSON.stringify(val);
    }
    return String(val);
  } catch (err) {
    console.error(`Redis GET error for key ${key}:`, err);
    return null;
  }
}

export async function set(key: string, value: string, ttlSeconds?: number): Promise<void> {
  try {
    if (ttlSeconds !== undefined) {
      await redis.set(key, value, { ex: ttlSeconds });
    } else {
      await redis.set(key, value);
    }
  } catch (err) {
    console.error(`Redis SET error for key ${key}:`, err);
  }
}

export async function del(key: string): Promise<void> {
  try {
    await redis.del(key);
  } catch (err) {
    console.error(`Redis DEL error for key ${key}:`, err);
  }
}

export async function incr(key: string): Promise<number> {
  try {
    return await redis.incr(key);
  } catch (err) {
    console.error(`Redis INCR error for key ${key}:`, err);
    return 1; // Return 1 as fallback to proceed
  }
}

export async function expire(key: string, ttlSeconds: number): Promise<void> {
  try {
    await redis.expire(key, ttlSeconds);
  } catch (err) {
    console.error(`Redis EXPIRE error for key ${key}:`, err);
  }
}
export default redis;
