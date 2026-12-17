import { BadRequestException, Injectable, Logger } from '@nestjs/common';

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const CLOUDFLARE_TEST_SECRET = '1x0000000000000000000000000000000AA';

interface TurnstileVerifyResponse {
  success?: boolean;
  'error-codes'?: string[];
}

@Injectable()
export class TurnstileService {
  private readonly logger = new Logger(TurnstileService.name);

  async verify(token: string, remoteIp?: string): Promise<void> {
    const secret = process.env.TURNSTILE_SECRET_KEY?.trim() || CLOUDFLARE_TEST_SECRET;
    const params = new URLSearchParams({
      secret,
      response: token,
    });

    if (remoteIp && remoteIp !== 'unknown') {
      params.set('remoteip', remoteIp);
    }

    let response: Response;
    try {
      response = await fetch(TURNSTILE_VERIFY_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });
    } catch (error) {
      this.logger.error('Turnstile request failed', error instanceof Error ? error.stack : undefined);
      throw new BadRequestException('Không thể xác thực chống bot. Vui lòng thử lại.');
    }

    if (!response.ok) {
      this.logger.warn(`Turnstile verify returned HTTP ${response.status}`);
      throw new BadRequestException('Xác thực chống bot không hợp lệ. Vui lòng thử lại.');
    }

    const payload = (await response.json()) as TurnstileVerifyResponse;
    if (payload.success !== true) {
      this.logger.warn(
        `Turnstile verification failed: ${(payload['error-codes'] ?? []).join(', ') || 'unknown'}`
      );
      throw new BadRequestException('Xác thực chống bot thất bại hoặc đã hết hạn. Vui lòng thử lại.');
    }
  }
}
