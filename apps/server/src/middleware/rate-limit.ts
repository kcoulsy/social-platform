import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import { RateLimitError } from "../lib/errors";

interface Bucket {
  tokens: number;
  lastRefill: number;
}

const buckets = new Map<string, Bucket>();

interface RateLimitOptions {
  key: string | ((c: Context) => string);
  limit: number;
  windowMs: number;
}

// NOTE: In-memory only — invalidated across processes. For multi-process prod, swap to Redis.
export function rateLimit({ key, limit, windowMs }: RateLimitOptions) {
  return createMiddleware<{ Variables: { user?: { id: string } } }>(async (c, next) => {
    const user = c.get("user" as never) as { id: string } | undefined;
    const ip = c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const resolvedKey = typeof key === "function" ? key(c) : key;
    const bucketKey = user ? `user:${user.id}:${resolvedKey}` : `ip:${ip}:${resolvedKey}`;

    const now = Date.now();
    let bucket = buckets.get(bucketKey);

    if (!bucket) {
      bucket = { tokens: limit, lastRefill: now };
      buckets.set(bucketKey, bucket);
    }

    const elapsed = now - bucket.lastRefill;
    const refill = (elapsed / windowMs) * limit;
    bucket.tokens = Math.min(limit, bucket.tokens + refill);
    bucket.lastRefill = now;

    if (bucket.tokens < 1) throw new RateLimitError();
    bucket.tokens -= 1;

    return next();
  });
}
