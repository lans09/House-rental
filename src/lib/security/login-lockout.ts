interface LockoutRecord {
  failures: number;
  lockedUntil: number | null;
  lastFailureAt: number;
}

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const FAILURE_WINDOW_MS = 30 * 60 * 1000; // reset stale failures after 30 mins

const lockoutMap = new Map<string, LockoutRecord>();

function normalizeKey(email: string): string {
  return email.trim().toLowerCase();
}

export function getLoginLockoutStatus(email: string): {
  locked: boolean;
  retryAfterSec: number;
  remainingAttempts: number;
} {
  const key = normalizeKey(email);
  const now = Date.now();
  const record = lockoutMap.get(key);

  if (!record) {
    return { locked: false, retryAfterSec: 0, remainingAttempts: MAX_FAILED_ATTEMPTS };
  }

  if (record.lockedUntil && now < record.lockedUntil) {
    return {
      locked: true,
      retryAfterSec: Math.max(1, Math.ceil((record.lockedUntil - now) / 1000)),
      remainingAttempts: 0,
    };
  }

  // Lock expired or stale failure window elapsed
  if (
    (record.lockedUntil && now >= record.lockedUntil) ||
    now - record.lastFailureAt > FAILURE_WINDOW_MS
  ) {
    lockoutMap.delete(key);
    return { locked: false, retryAfterSec: 0, remainingAttempts: MAX_FAILED_ATTEMPTS };
  }

  return {
    locked: false,
    retryAfterSec: 0,
    remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - record.failures),
  };
}

export function recordFailedLogin(email: string): {
  justLocked: boolean;
  locked: boolean;
  failures: number;
  remainingAttempts: number;
  retryAfterSec: number;
} {
  const key = normalizeKey(email);
  const now = Date.now();
  const existing = lockoutMap.get(key);

  const baseFailures =
    existing && now - existing.lastFailureAt <= FAILURE_WINDOW_MS && !existing.lockedUntil
      ? existing.failures
      : 0;

  const failures = baseFailures + 1;
  const justLocked = failures >= MAX_FAILED_ATTEMPTS;
  const lockedUntil = justLocked ? now + LOCKOUT_DURATION_MS : null;

  lockoutMap.set(key, {
    failures,
    lockedUntil,
    lastFailureAt: now,
  });

  return {
    justLocked,
    locked: justLocked,
    failures,
    remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - failures),
    retryAfterSec: justLocked ? Math.ceil(LOCKOUT_DURATION_MS / 1000) : 0,
  };
}

export function clearFailedLogins(email: string): void {
  lockoutMap.delete(normalizeKey(email));
}
