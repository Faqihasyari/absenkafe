export const LOGIN_RATE_LIMIT_MAX_ATTEMPTS = 10;
export const LOGIN_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

export interface RateLimitStatus {
  limited: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function getClientIpFromHeaders(
  headersList?: Pick<Headers, "get"> | null
): string {
  const forwardedFor = headersList?.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }

  const realIp = headersList?.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "unknown";
}

export function buildLoginRateLimitKey(ip: string, email: string): string {
  return `${ip.trim() || "unknown"}:${email.trim().toLowerCase()}`;
}

export function createLoginRateLimiter(options?: {
  maxAttempts?: number;
  windowMs?: number;
  sweepIntervalOps?: number;
}) {
  const maxAttempts = options?.maxAttempts ?? LOGIN_RATE_LIMIT_MAX_ATTEMPTS;
  const windowMs = options?.windowMs ?? LOGIN_RATE_LIMIT_WINDOW_MS;
  const sweepIntervalOps = options?.sweepIntervalOps ?? 100;

  const attempts = new Map<string, number[]>();
  let opCount = 0;

  function pruneKey(key: string, now: number): number[] {
    const cutoff = now - windowMs;
    const list = attempts.get(key);
    if (!list || list.length === 0) return [];

    const recent = list.filter((ts) => ts > cutoff);
    if (recent.length === 0) {
      attempts.delete(key);
    } else if (recent.length !== list.length) {
      attempts.set(key, recent);
    }
    return recent;
  }

  function sweepStale(now: number): void {
    const cutoff = now - windowMs;
    for (const [key, list] of attempts.entries()) {
      const recent = list.filter((ts) => ts > cutoff);
      if (recent.length === 0) {
        attempts.delete(key);
      } else if (recent.length !== list.length) {
        attempts.set(key, recent);
      }
    }
  }

  function maybeSweep(now: number): void {
    opCount += 1;
    if (opCount >= sweepIntervalOps || attempts.size > 1000) {
      opCount = 0;
      sweepStale(now);
    }
  }

  function toStatus(recent: number[], now: number): RateLimitStatus {
    const limited = recent.length >= maxAttempts;
    const remaining = Math.max(0, maxAttempts - recent.length);
    const oldest = recent[0];
    const retryAfterSeconds =
      limited && oldest !== undefined
        ? Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
        : 0;
    return { limited, remaining, retryAfterSeconds };
  }

  return {
    check(key: string, now = Date.now()): RateLimitStatus {
      maybeSweep(now);
      const recent = pruneKey(key, now);
      return toStatus(recent, now);
    },
    recordFailure(key: string, now = Date.now()): RateLimitStatus {
      maybeSweep(now);
      const recent = pruneKey(key, now);
      recent.push(now);
      attempts.set(key, recent);
      return toStatus(recent, now);
    },
    reset(key: string): void {
      attempts.delete(key);
    },
    size(): number {
      return attempts.size;
    },
  };
}

const globalForLimiter = globalThis as unknown as {
  loginRateLimiter?: ReturnType<typeof createLoginRateLimiter>;
};

export const loginRateLimiter =
  globalForLimiter.loginRateLimiter ?? createLoginRateLimiter();

if (process.env.NODE_ENV !== "production") {
  globalForLimiter.loginRateLimiter = loginRateLimiter;
}
