import "server-only";

/**
 * Fixed-window rate limiter kept in process memory.
 * For multi-instance deployments swap the Map for Redis/Upstash.
 */
type Bucket = { count: number; resetAt: number };
const g = globalThis as unknown as { __omenRl?: Map<string, Bucket> };
const buckets = (g.__omenRl ??= new Map());

export function rateLimit(key: string, limit: number, windowMs: number) {
  const t = Date.now();
  let b = buckets.get(key);
  if (!b || b.resetAt <= t) {
    b = { count: 0, resetAt: t + windowMs };
    buckets.set(key, b);
  }
  b.count++;
  if (buckets.size > 50_000) {
    for (const [k, v] of buckets) if (v.resetAt <= t) buckets.delete(k);
  }
  return { ok: b.count <= limit, retryAfter: Math.ceil((b.resetAt - t) / 1000) };
}
