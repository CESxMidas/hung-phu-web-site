import { createHash, randomBytes } from 'node:crypto';
import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type {
  AuthUser,
  ChangePasswordRequest,
  ForgotPasswordRequest,
  LoginRequest,
  ResetPasswordRequest,
} from '@hungphu/shared';
import bcrypt from 'bcryptjs';
import { MailService } from '../common/mail.service';
import { PrismaService } from '../prisma/prisma.service';
import { LoginRateLimitService } from './login-rate-limit.service';

export const BCRYPT_COST = 12;

const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;
// Mã băm giả hợp lệ dùng khi không tìm thấy email để tránh chênh lệch thời gian phản hồi
const DUMMY_BCRYPT_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO6V6uP9e6q7r5H9w0lQ2o9e8x7y6z5aW';
const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';
const FORGOT_PASSWORD_NEUTRAL_MESSAGE =
  'Nếu email tồn tại và đang hoạt động, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu.';

function hashResetToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly rateLimit: LoginRateLimitService,
    private readonly mailService: MailService
  ) {}

  async login(
    input: LoginRequest,
    clientIp: string
  ): Promise<{ accessToken: string; user: AuthUser }> {
    this.rateLimit.assertNotRateLimited(clientIp);

    const normalizedEmail = input.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        tokenVersion: true,
        passwordHash: true,
      },
    });

    if (!user) {
      await bcrypt.compare(input.password, DUMMY_BCRYPT_HASH);
      this.rateLimit.recordFailure(clientIp);
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
    }

    const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
    if (!passwordMatches || !user.isActive) {
      this.rateLimit.recordFailure(clientIp);
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
    }

    this.rateLimit.reset(clientIp);

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      tv: user.tokenVersion,
    });

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        isActive: user.isActive,
      },
    };
  }

  async forgotPassword(input: ForgotPasswordRequest, clientIp: string): Promise<{ message: string }> {
    const rateKey = `forgot:${clientIp}`;
    this.rateLimit.assertNotRateLimited(rateKey);
    this.rateLimit.recordFailure(rateKey);

    const normalizedEmail = input.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      return { message: FORGOT_PASSWORD_NEUTRAL_MESSAGE };
    }

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = hashResetToken(rawToken);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + RESET_TOKEN_TTL_MS);

    await this.prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: now },
      });

      await tx.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });
    });

    const adminAppUrl = (process.env.ADMIN_APP_URL ?? 'http://localhost:3001').replace(/\/+$/, '');
    const resetUrl = `${adminAppUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

    await this.mailService.sendPasswordResetEmail({
      to: user.email,
      fullName: user.fullName,
      resetUrl,
    });

    return { message: FORGOT_PASSWORD_NEUTRAL_MESSAGE };
  }

  async resetPassword(input: ResetPasswordRequest, clientIp: string): Promise<{ message: string }> {
    const rateKey = `reset:${clientIp}`;
    this.rateLimit.assertNotRateLimited(rateKey);

    const tokenHash = hashResetToken(input.token);
    const now = new Date();

    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            isActive: true,
          },
        },
      },
    });

    if (!record || record.usedAt !== null || record.expiresAt <= now || !record.user.isActive) {
      this.rateLimit.recordFailure(rateKey);
      throw new BadRequestException('Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: record.user.id },
        data: {
          passwordHash,
          tokenVersion: { increment: 1 },
        },
      });

      await tx.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: now },
      });
    });

    this.rateLimit.reset(rateKey);
    return { message: 'Đặt lại mật khẩu thành công.' };
  }

  async changePassword(userId: string, input: ChangePasswordRequest): Promise<{ message: string }> {
    const rateKey = `change-pw:${userId}`;
    this.rateLimit.assertNotRateLimited(rateKey);

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        isActive: true,
        passwordHash: true,
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Tài khoản không tồn tại hoặc đã bị khóa.');
    }

    const matches = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!matches) {
      this.rateLimit.recordFailure(rateKey);
      throw new BadRequestException('Mật khẩu hiện tại không đúng.');
    }

    this.rateLimit.reset(rateKey);

    const passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_COST);
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        tokenVersion: { increment: 1 },
      },
    });

    return { message: 'Đổi mật khẩu thành công.' };
  }
}
