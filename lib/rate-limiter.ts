// In-memory rate-limiting store for authentication attempts
const loginAttempts = new Map<string, { count: number; resetTime: number }>();
const MAX_ATTEMPTS = parseInt(process.env.MAX_LOGIN_ATTEMPTS || "10", 10);
const LOCKOUT_MINUTES = parseInt(process.env.LOCKOUT_MINUTES || "1", 10);

export function checkRateLimit(key: string): { allowed: boolean; remainingMinutes?: number } {
  const now = Date.now();
  const record = loginAttempts.get(key);

  if (!record) {
    return { allowed: true };
  }

  if (now > record.resetTime) {
    loginAttempts.delete(key);
    return { allowed: true };
  }

  if (record.count >= MAX_ATTEMPTS) {
    const remainingMinutes = Math.ceil((record.resetTime - now) / (60 * 1000));
    return { allowed: false, remainingMinutes };
  }

  return { allowed: true };
}

export function recordFailedAttempt(key: string) {
  const now = Date.now();
  const record = loginAttempts.get(key);

  if (!record || now > record.resetTime) {
    loginAttempts.set(key, { count: 1, resetTime: now + LOCKOUT_MINUTES * 60 * 1000 });
  } else {
    record.count += 1;
  }
}

export function resetRateLimit(key: string) {
  loginAttempts.delete(key);
}

export function resetRateLimitsForUser(username: string) {
  const cleanUsername = username.toLowerCase().trim();
  loginAttempts.forEach((_, k) => {
    if (k.startsWith(`${cleanUsername}:`)) {
      loginAttempts.delete(k);
    }
  });
}

export function clearAllRateLimits() {
  loginAttempts.clear();
}

export function getRateLimitStatus(username: string): { locked: boolean; count: number; remainingMinutes: number } {
  const cleanUsername = username.toLowerCase().trim();
  let result = { locked: false, count: 0, remainingMinutes: 0 };
  loginAttempts.forEach((v, k) => {
    if (k.startsWith(`${cleanUsername}:`)) {
      const now = Date.now();
      if (now > v.resetTime) {
        loginAttempts.delete(k);
        return;
      }
      if (v.count >= MAX_ATTEMPTS) {
        result = {
          locked: true,
          count: v.count,
          remainingMinutes: Math.ceil((v.resetTime - now) / (60 * 1000)),
        };
      } else {
        result = {
          locked: false,
          count: v.count,
          remainingMinutes: 0,
        };
      }
    }
  });
  return result;
}
