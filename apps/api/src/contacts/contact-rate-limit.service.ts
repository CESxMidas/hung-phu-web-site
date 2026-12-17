import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export const MAX_CONTACT_REQUESTS = 5;
export const CONTACT_WINDOW_MS = 15 * 60 * 1000;
const MAX_TRACKED_KEYS = 1000;

@Injectable()
export class ContactRateLimitService {
  private readonly attempts = new Map<string, RateLimitEntry>();

  consumeAttempt(key: string, now: number = Date.now()): void {
    if (this.attempts.size > MAX_TRACKED_KEYS) {
      this.pruneExpired(now);
    }

    const entry = this.attempts.get(key);
    if (!entry || now >= entry.resetAt) {
      this.attempts.set(key, { count: 1, resetAt: now + CONTACT_WINDOW_MS });
      return;
    }

    if (entry.count >= MAX_CONTACT_REQUESTS) {
      throw new HttpException(
        'Bạn đã gửi quá nhiều yêu cầu liên hệ. Vui lòng thử lại sau 15 phút.',
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    entry.count += 1;
  }

  private pruneExpired(now: number): void {
    for (const [entryKey, entry] of this.attempts.entries()) {
      if (now >= entry.resetAt) {
        this.attempts.delete(entryKey);
      }
    }
  }
}
