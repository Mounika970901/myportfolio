import { createClient } from 'redis';
import { env } from './env.js';

let redisClient = null;
let redisReady = false;

export async function connectRedis() {
  if (!env.redisUrl) {
    console.info('[redis] REDIS_URL not set; using in-memory rate-limit store (configure Redis in production).');
    return null;
  }

  try {
    const client = createClient({
      url: env.redisUrl,
      socket: {
        reconnectStrategy: (retries) => {
          if (retries > 10) return new Error('Redis reconnect limit reached');
          return Math.min(retries * 200, 3000);
        },
      },
    });

    client.on('error', (err) => {
      redisReady = false;
      console.error('[redis] Error:', err.message);
    });

    client.on('ready', () => {
      redisReady = true;
      console.log('[redis] Connected and ready');
    });

    client.on('end', () => {
      redisReady = false;
    });

    await client.connect();
    redisClient = client;
    return client;
  } catch (err) {
    console.error('[redis] Failed to connect; falling back to in-memory store:', err.message);
    redisClient = null;
    redisReady = false;
    return null;
  }
}

export function getRedisClient() {
  return redisReady ? redisClient : null;
}

export function isRedisReady() {
  return redisReady;
}

export async function disconnectRedis() {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch {
      // ignore close errors
    } finally {
      redisClient = null;
      redisReady = false;
    }
  }
}

