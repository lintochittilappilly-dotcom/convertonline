/**
 * Fixed-window rate limiting for the public endpoints.
 *
 * The service runs as one process, so counters live in memory: a restart starts a
 * fresh window, and a second replica would count separately. That is the trade for
 * having no Redis. A window starts on the first request from a key, so the limit is
 * exact within each window rather than averaging over time.
 */

type Limiter = {
  take(key: string): { ok: true } | { ok: false; retryAfter: number };
  /** Drop expired windows so the map does not grow with unique addresses. */
  prune(): void;
};

export function createLimiter(
  limit: number,
  windowMs: number,
  now: () => number = Date.now,
): Limiter {
  const windows = new Map<string, { count: number; resetAt: number }>();

  return {
    take(key) {
      if (limit <= 0) return { ok: true };

      const at = now();
      const current = windows.get(key);

      if (!current || current.resetAt <= at) {
        windows.set(key, { count: 1, resetAt: at + windowMs });
        return { ok: true };
      }

      current.count += 1;
      if (current.count <= limit) return { ok: true };

      return { ok: false, retryAfter: Math.max(1, Math.ceil((current.resetAt - at) / 1000)) };
    },

    prune() {
      const at = now();
      for (const [key, entry] of windows) {
        if (entry.resetAt <= at) windows.delete(key);
      }
    },
  };
}
