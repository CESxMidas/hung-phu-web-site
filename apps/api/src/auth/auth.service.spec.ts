import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import type { MailService } from '../common/mail.service';
import type { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';
import { LoginRateLimitService, MAX_LOGIN_ATTEMPTS } from './login-rate-limit.service';

describe('AuthService & LoginRateLimitService', () => {
  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    passwordResetToken: {
      findUnique: jest.fn(),
      updateMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn(),
  } as unknown as PrismaService;

  const mockJwtService = {
    signAsync: jest.fn(),
  } as unknown as JwtService;

  const mockMailService = {
    sendPasswordResetEmail: jest.fn(),
  } as unknown as MailService;

  let rateLimit: LoginRateLimitService;
  let authService: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    rateLimit = new LoginRateLimitService();
    authService = new AuthService(mockPrisma, mockJwtService, rateLimit, mockMailService);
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
      tokenVersion: 0,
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

  it('blocks IP with 429 after 5 failed login attempts and signs sub+tv on success', async () => {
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
      slug: 'admin',
      email: 'admin@hungphu.vn',
      fullName: 'Admin',
      role: 'ADMIN',
      permissions: [],
      avatarUrl: null,
      phone: null,
      dateOfBirth: null,
      profileCompleted: true,
      isActive: true,
      tokenVersion: 3,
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
    expect(mockJwtService.signAsync).toHaveBeenCalledWith({ sub: 'user-1', tv: 3 });
  }, 15_000);

  it('forgotPassword throws 404 for unknown email, 403 for locked user, and sends email for active user', async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValueOnce(null);
    await expect(
      authService.forgotPassword({ email: 'nobody@hungphu.vn' }, '10.0.0.2')
    ).rejects.toThrow(NotFoundException);
    expect(mockMailService.sendPasswordResetEmail).not.toHaveBeenCalled();

    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'user-locked',
      email: 'locked@hungphu.vn',
      fullName: 'Locked User',
      isActive: false,
    });
    await expect(
      authService.forgotPassword({ email: 'locked@hungphu.vn' }, '10.0.0.21')
    ).rejects.toThrow(ForbiddenException);
    expect(mockMailService.sendPasswordResetEmail).not.toHaveBeenCalled();

    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'user-1',
      email: 'admin@hungphu.vn',
      fullName: 'Admin',
      isActive: true,
    });
    (mockPrisma.$transaction as jest.Mock).mockImplementation(
      async (cb: (tx: typeof mockPrisma) => Promise<void>) => cb(mockPrisma)
    );

    const activeRes = await authService.forgotPassword(
      { email: 'admin@hungphu.vn' },
      '10.0.0.3'
    );
    expect(activeRes.message).toContain('Đã gửi hướng dẫn đặt lại mật khẩu');
    expect(mockPrisma.passwordResetToken.updateMany).toHaveBeenCalledTimes(1);
    expect(mockPrisma.passwordResetToken.create).toHaveBeenCalledTimes(1);
    expect(mockMailService.sendPasswordResetEmail).toHaveBeenCalledTimes(1);
  });

  it('resetPassword rejects expired tokens and increments tokenVersion on valid token', async () => {
    (mockPrisma.passwordResetToken.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'tok-1',
      usedAt: null,
      expiresAt: new Date(Date.now() - 10_000),
      user: { id: 'user-1', isActive: true },
    });

    await expect(
      authService.resetPassword(
        {
          token: 'raw-token',
          password: 'NewPassword@123',
          confirmPassword: 'NewPassword@123',
        },
        '10.0.0.4'
      )
    ).rejects.toThrow(BadRequestException);

    (mockPrisma.passwordResetToken.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'tok-2',
      usedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      user: { id: 'user-1', isActive: true },
    });
    (mockPrisma.$transaction as jest.Mock).mockImplementation(
      async (cb: (tx: typeof mockPrisma) => Promise<void>) => cb(mockPrisma)
    );

    const res = await authService.resetPassword(
      {
        token: 'raw-token',
        password: 'NewPassword@123',
        confirmPassword: 'NewPassword@123',
      },
      '10.0.0.5'
    );
    expect(res.message).toContain('thành công');
    expect(mockPrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-1' },
        data: expect.objectContaining({ tokenVersion: { increment: 1 } }),
      })
    );
    expect(mockPrisma.passwordResetToken.update).toHaveBeenCalledTimes(1);
  });

  it('changePassword rate-limits wrong currentPassword and increments tokenVersion on success', async () => {
    const oldHash = await bcrypt.hash('OldPassword@123', 4);
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: 'user-1',
      isActive: true,
      passwordHash: oldHash,
    });

    for (let i = 0; i < MAX_LOGIN_ATTEMPTS; i += 1) {
      await expect(
        authService.changePassword('user-1', {
          currentPassword: 'WrongPassword@123',
          newPassword: 'NewPassword@123',
          confirmPassword: 'NewPassword@123',
        })
      ).rejects.toThrow(BadRequestException);
    }

    try {
      await authService.changePassword('user-1', {
        currentPassword: 'WrongPassword@123',
        newPassword: 'NewPassword@123',
        confirmPassword: 'NewPassword@123',
      });
      fail('Expected 429 Too Many Requests');
    } catch (err) {
      expect(err).toBeInstanceOf(HttpException);
      expect((err as HttpException).getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
    }

    rateLimit.reset('change-pw:user-1');
    (mockPrisma.user.update as jest.Mock).mockResolvedValueOnce({
      id: 'user-1',
      tokenVersion: 3,
    });
    (mockJwtService.signAsync as jest.Mock).mockResolvedValueOnce('refreshed-jwt-token');
    const res = await authService.changePassword('user-1', {
      currentPassword: 'OldPassword@123',
      newPassword: 'NewPassword@123',
      confirmPassword: 'NewPassword@123',
    });
    expect(res.message).toContain('thành công');
    expect(res.accessToken).toBeTruthy();
    expect(mockPrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-1' },
        data: expect.objectContaining({ tokenVersion: { increment: 1 } }),
      })
    );
    expect(mockJwtService.signAsync).toHaveBeenCalledWith({ sub: 'user-1', tv: 3 });
  });

  it('activateAccount sets passwordHash, activates user, and marks invite token used', async () => {
    (mockPrisma.passwordResetToken.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'invite-1',
      usedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      user: { id: 'editor-1', email: 'editor@hungphu.local' },
    });
    (mockPrisma.$transaction as jest.Mock).mockImplementation(
      async (cb: (tx: typeof mockPrisma) => Promise<void>) => cb(mockPrisma)
    );

    const res = await authService.activateAccount(
      {
        token: 'invite-raw-token',
        password: 'NewPassword@123',
        confirmPassword: 'NewPassword@123',
      },
      '10.0.0.9'
    );

    expect(res.message).toContain('Kích hoạt');
    expect(res.email).toBe('editor@hungphu.local');
    expect(mockPrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'editor-1' },
        data: expect.objectContaining({
          isActive: true,
          tokenVersion: { increment: 1 },
        }),
      })
    );
    expect(mockPrisma.passwordResetToken.update).toHaveBeenCalledTimes(1);
  });

  it('updateProfile updates own profile fields and returns clean AuthUser', async () => {
    (mockPrisma.user.update as jest.Mock).mockResolvedValueOnce({
      id: 'user-1',
      slug: 'hung-phu-admin',
      email: 'admin@hungphu.vn',
      fullName: 'Nguyễn Quản Lý',
      role: 'ADMIN',
      permissions: [],
      avatarUrl: 'https://res.cloudinary.com/demo/image/upload/avatar.webp',
      phone: '0912345678',
      dateOfBirth: new Date('1995-05-20T00:00:00.000Z'),
      profileCompleted: true,
      isActive: true,
    });

    const res = await authService.updateProfile('user-1', {
      fullName: 'Nguyễn Quản Lý',
      avatarUrl: 'https://res.cloudinary.com/demo/image/upload/avatar.webp',
      phone: '0912345678',
      dateOfBirth: '1995-05-20',
    });

    expect(res.user.fullName).toBe('Nguyễn Quản Lý');
    expect(res.user.dateOfBirth).toBe('1995-05-20');
    expect(res.user.profileCompleted).toBe(true);
    expect(mockPrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-1' },
        data: expect.objectContaining({
          fullName: 'Nguyễn Quản Lý',
          profileCompleted: true,
        }),
      })
    );
  });
});
