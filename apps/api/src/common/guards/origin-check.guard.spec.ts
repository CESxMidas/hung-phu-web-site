import { type ExecutionContext, ForbiddenException } from '@nestjs/common';
import { OriginCheckGuard } from './origin-check.guard';

function createRequestContext(method: string, origin?: string): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({
        method,
        headers: origin ? { origin } : {},
      }),
    }),
  } as unknown as ExecutionContext;
}

describe('OriginCheckGuard', () => {
  const originalCorsOrigins = process.env.CORS_ORIGINS;
  let guard: OriginCheckGuard;

  beforeEach(() => {
    process.env.CORS_ORIGINS = 'http://localhost:3000,http://localhost:3001';
    guard = new OriginCheckGuard();
  });

  afterAll(() => {
    process.env.CORS_ORIGINS = originalCorsOrigins;
  });

  it('allows GET requests without an Origin header', () => {
    expect(guard.canActivate(createRequestContext('GET'))).toBe(true);
  });

  it('blocks POST requests missing an Origin header', () => {
    expect(() => guard.canActivate(createRequestContext('POST'))).toThrow(ForbiddenException);
  });

  it('blocks POST requests from an untrusted Origin', () => {
    expect(() => guard.canActivate(createRequestContext('POST', 'https://evil.example'))).toThrow(
      ForbiddenException
    );
  });

  it('allows POST requests from an allowed Origin', () => {
    expect(guard.canActivate(createRequestContext('POST', 'http://localhost:3001'))).toBe(true);
  });
});
