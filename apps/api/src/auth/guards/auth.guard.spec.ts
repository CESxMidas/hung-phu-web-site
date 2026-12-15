import { type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import { ACCESS_TOKEN_COOKIE_NAME } from '../../common/cookies';
import type { PrismaService } from '../../prisma/prisma.service';
import type { AuthenticatedRequest } from '../decorators/current-user.decorator';
import { AuthGuard } from './auth.guard';

function createHttpContext(cookie?: string): {
  context: ExecutionContext;
  request: Partial<AuthenticatedRequest>;
} {
  const request: Partial<AuthenticatedRequest> = {
    headers: cookie ? { cookie } : {},
  };

  const context = {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;

  return { context, request };
}

describe('AuthGuard', () => {
  const mockJwtService = {
    verifyAsync: jest.fn(),
  } as unknown as JwtService;

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
    },
  } as unknown as PrismaService;

  let guard: AuthGuard;

  beforeEach(() => {
    jest.clearAllMocks();
    guard = new AuthGuard(mockJwtService, mockPrisma);
  });

  it('rejects requests without the auth cookie', async () => {
    const { context } = createHttpContext();
    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects requests with an invalid JWT', async () => {
    (mockJwtService.verifyAsync as jest.Mock).mockRejectedValue(new Error('bad token'));
    const { context } = createHttpContext(`${ACCESS_TOKEN_COOKIE_NAME}=bad.token.value`);

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects inactive users even when JWT is valid', async () => {
    (mockJwtService.verifyAsync as jest.Mock).mockResolvedValue({ sub: 'user-1' });
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: 'user-1',
      email: 'editor@hungphu.vn',
      fullName: 'Editor',
      role: 'EDITOR',
      isActive: false,
    });

    const { context } = createHttpContext(`${ACCESS_TOKEN_COOKIE_NAME}=valid.token`);
    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('attaches clean DB user to request when token and user are valid', async () => {
    const dbUser = {
      id: 'user-1',
      email: 'admin@hungphu.vn',
      fullName: 'Admin',
      role: 'ADMIN',
      isActive: true,
    };
    (mockJwtService.verifyAsync as jest.Mock).mockResolvedValue({ sub: 'user-1' });
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(dbUser);

    const { context, request } = createHttpContext(`${ACCESS_TOKEN_COOKIE_NAME}=valid.token`);
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual(dbUser);
  });
});
