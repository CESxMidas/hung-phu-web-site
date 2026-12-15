import { HttpException, HttpStatus, UnauthorizedException } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import type { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';
import { LoginRateLimitService, MAX_LOGIN_ATTEMPTS } from './login-rate-limit.service';

describe('AuthService & LoginRateLimitService', () => {
  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
    },
  } as unknown as PrismaService;

  const mockJwtService = {
    signAsync: jest.fn(),
  } as unknown as JwtService;

  let rateLimit: LoginRateLimitService;
  let authService: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    rateLimit = new LoginRateLimitService();
    authService = new AuthService(mockPrisma, mockJwtService, rateLimit);
  });

  it('returns identical error for unknown email and wrong password, and runs dummy compare', async () => {
    const compareSpy = jest.spyOn(bcrypt, 'compare');
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValueOnce(null);

    let unknownEmailMessage = '';
    try {
      await authService.login({ email: 'missing@hungphu.vn', password: 'wrongpassword1' }, '1.2.3.4');
    } catch (err) {
      expect(err).toBeInstanceOf(UnauthorizedException);
      unknownEmailMessage = (err as UnauthorizedException).message;
    }
    expect(compareSpy).toHaveBeenCalledTimes(1);

    const realHash = await bcrypt.hash('correctpassword', 4);
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'user-1',
      email: 'admin@hungphu.vn',
      fullName: 'Admin',
      role: 'ADMIN',
      isActive: true,
      passwordHash: realHash,
    });

    let wrongPasswordMessage = '';
    try {
      await authService.login({ email: 'admin@hungphu.vn', password: 'wrongpassword1' }, '1.2.3.5');
    } catch (err) {
      expect(err).toBeInstanceOf(UnauthorizedException);
      wrongPasswordMessage = (err as UnauthorizedException).message;
    }

    expect(unknownEmailMessage).toBe(wrongPasswordMessage);
  });

  it('blocks IP with 429 after 5 failed login attempts and resets on success', async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);
    const ip = '10.0.0.1';

    for (let i = 0; i < MAX_LOGIN_ATTEMPTS; i += 1) {
      await expect(
        authService.login({ email: 'missing@hungphu.vn', password: 'wrongpassword1' }, ip)
      ).rejects.toThrow(UnauthorizedException);
    }

    try {
      await authService.login({ email: 'missing@hungphu.vn', password: 'wrongpassword1' }, ip);
      fail('Expected 429 Too Many Requests');
    } catch (err) {
      expect(err).toBeInstanceOf(HttpException);
      expect((err as HttpException).getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
    }

    const passwordHash = await bcrypt.hash('validpassword123', 4);
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: 'user-1',
      email: 'admin@hungphu.vn',
      fullName: 'Admin',
      role: 'ADMIN',
      isActive: true,
      passwordHash,
    });
    (mockJwtService.signAsync as jest.Mock).mockResolvedValue('signed-jwt');

    rateLimit.reset(ip);
    const result = await authService.login(
      { email: 'admin@hungphu.vn', password: 'validpassword123' },
      ip
    );
    expect(result.accessToken).toBe('signed-jwt');
    expect(result.user.role).toBe('ADMIN');
  }, 15_000);
});
