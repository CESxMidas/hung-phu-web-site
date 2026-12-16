import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export const MAX_LOGIN_ATTEMPTS = 5;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_TRACKED_KEYS = 1000;
const DEFAULT_RATE_LIMIT_MESSAGE = 'Too many attempts. Please try again later.';

@Injectable()
export class LoginRateLimitService {
  private readonly attempts = new Map<string, RateLimitEntry>();

  assertNotRateLimited(
    key: string,
    now: number = Date.now(),
    message: string = DEFAULT_RATE_LIMIT_MESSAGE
  ): void {
    const entry = this.attempts.get(key);
    if (!entry) {
      return;
    }

    if (now >= entry.resetAt) {
      this.attempts.delete(key);
      return;
    }

    if (entry.count >= MAX_LOGIN_ATTEMPTS) {
      throw new HttpException(message, HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  recordFailure(key: string, now: number = Date.now()): void {
    if (this.attempts.size > MAX_TRACKED_KEYS) {
      this.pruneExpired(now);
    }

    const entry = this.attempts.get(key);
    if (!entry || now >= entry.resetAt) {
      this.attempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
      return;
    }

    entry.count += 1;
  }

  reset(key: string): void {
    this.attempts.delete(key);
  }

  private pruneExpired(now: number): void {
    for (const [entryKey, entry] of this.attempts.entries()) {
      if (now >= entry.resetAt) {
        this.attempts.delete(entryKey);
      }
    }
  }
}
