import Redis from "ioredis";
import { env } from "@/lib/env";

// Singleton Redis client — survives Next.js dev-server hot reloads.
const globalForRedis = globalThis as unknown as { redis?: Redis };

export const redis =
  globalForRedis.redis ?? new Redis(env.REDIS_URL, { maxRetriesPerRequest: 2 });

if (process.env.NODE_ENV !== "production") globalForRedis.redis = redis;
