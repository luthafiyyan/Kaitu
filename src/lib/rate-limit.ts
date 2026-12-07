import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

interface RateLimitResult {
  success: boolean;
  remaining: number;
  reset: number;
}

const memoryStore = new Map<string, { count: number; resetAt: number }>();

const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

const redis =
  redisUrl && redisToken
    ? new Redis({ url: redisUrl, token: redisToken })
    : null;

const limiters = new Map<string, Ratelimit>();

function getUpstashLimiter(prefix: string, maxRequests: number, windowSeconds: number) {
  if (!redis) return null;
  const key = `${prefix}:${maxRequests}:${windowSeconds}`;
  let limiter = limiters.get(key);
  if (!limiter) {
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(maxRequests, `${windowSeconds} s`),
      prefix: `kaitu_rl_${prefix}`,
    });
    limiters.set(key, limiter);
  }
  return limiter;
}

export async function checkRateLimit(
  identifier: string,
  prefix: string,
  maxRequests: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const limiter = getUpstashLimiter(prefix, maxRequests, windowSeconds);
  if (limiter) {
    const res = await limiter.limit(identifier);
    return {
      success: res.success,
      remaining: res.remaining,
      reset: res.reset,
    };
  }

  // Fallback in-memory rate limiter for local/single-instance use
  const now = Date.now();
  const key = `${prefix}:${identifier}`;
  const entry = memoryStore.get(key);

  if (!entry || now > entry.resetAt) {
    const resetAt = now + windowSeconds * 1000;
    memoryStore.set(key, { count: 1, resetAt });
    return { success: true, remaining: maxRequests - 1, reset: resetAt };
  }

  if (entry.count >= maxRequests) {
    return { success: false, remaining: 0, reset: entry.resetAt };
  }

  entry.count += 1;
  return {
    success: true,
    remaining: Math.max(0, maxRequests - entry.count),
    reset: entry.resetAt,
  };
}
