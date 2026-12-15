import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export const MAX_LOGIN_ATTEMPTS = 5;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;

@Injectable()
export class LoginRateLimitService {
  private readonly attempts = new Map<string, RateLimitEntry>();

  assertNotRateLimited(ip: string, now: number = Date.now()): void {
    const entry = this.attempts.get(ip);
    if (!entry) {
      return;
    }

    if (now >= entry.resetAt) {
      this.attempts.delete(ip);
      return;
    }

    if (entry.count >= MAX_LOGIN_ATTEMPTS) {
      throw new HttpException(
        'Too many failed login attempts. Please try again later.',
        HttpStatus.TOO_MANY_REQUESTS
      );
    }
  }

  recordFailure(ip: string, now: number = Date.now()): void {
    const entry = this.attempts.get(ip);
    if (!entry || now >= entry.resetAt) {
      this.attempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
      return;
    }

    entry.count += 1;
  }

  reset(ip: string): void {
    this.attempts.delete(ip);
  }
}
