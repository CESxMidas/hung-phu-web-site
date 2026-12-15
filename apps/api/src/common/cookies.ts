import type { CookieOptions } from 'express';

export const ACCESS_TOKEN_COOKIE_NAME = 'hp_access_token';

const DURATION_UNITS_MS: Record<string, number> = {
  s: 1_000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
};

export function parseCookieHeader(cookieHeader?: string): Record<string, string> {
  if (!cookieHeader) {
    return {};
  }

  const cookies: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const separatorIndex = part.indexOf('=');
    if (separatorIndex <= 0) {
      continue;
    }

    const name = part.slice(0, separatorIndex).trim();
    const rawValue = part.slice(separatorIndex + 1).trim();
    if (!name) {
      continue;
    }

    try {
      cookies[name] = decodeURIComponent(rawValue);
    } catch {
      cookies[name] = rawValue;
    }
  }

  return cookies;
}

export function parseExpiresInToMs(expiresIn: string): number {
  const trimmed = expiresIn.trim();
  const match = /^(\d+)([smhd])$/i.exec(trimmed);
  if (match) {
    const rawAmount = match[1];
    const rawUnit = match[2];
    if (rawAmount && rawUnit) {
      const multiplier = DURATION_UNITS_MS[rawUnit.toLowerCase()];
      if (multiplier !== undefined) {
        return Number(rawAmount) * multiplier;
      }
    }
  }

  const asSeconds = Number(trimmed);
  if (Number.isFinite(asSeconds) && asSeconds > 0) {
    return asSeconds * 1_000;
  }

  return DURATION_UNITS_MS.d ?? 86_400_000;
}

export function buildAuthCookieOptions(nodeEnv: string, maxAgeMs?: number): CookieOptions {
  const options: CookieOptions = {
    httpOnly: true,
    secure: nodeEnv === 'production',
    sameSite: 'lax',
    path: '/',
  };

  if (maxAgeMs !== undefined) {
    options.maxAge = maxAgeMs;
  }

  return options;
}
