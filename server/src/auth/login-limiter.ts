const MAX_FAILURES = 5;
const WINDOW_MS = 60_000;

/** In memory is enough: the API is a single local process (ADR-0001). */
export class LoginLimiter {
  private readonly failures = new Map<string, { count: number; resetAt: number }>();

  isBlocked(key: string, now = Date.now()): boolean {
    const entry = this.failures.get(key);
    return !!entry && entry.resetAt > now && entry.count >= MAX_FAILURES;
  }

  recordFailure(key: string, now = Date.now()) {
    for (const [k, v] of this.failures) if (v.resetAt <= now) this.failures.delete(k);
    const entry = this.failures.get(key) ?? { count: 0, resetAt: now + WINDOW_MS };
    entry.count++;
    this.failures.set(key, entry);
  }

  reset(key: string) {
    this.failures.delete(key);
  }
}
