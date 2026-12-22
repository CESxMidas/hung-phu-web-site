import { createHash, randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  type ActivateAccountRequest,
  type AuthUser,
  type ChangePasswordRequest,
  type CompleteProfileRequest,
  type ForgotPasswordRequest,
  type LoginRequest,
  PERMISSIONS,
  type Permission,
  type ResetPasswordRequest,
  type UpdateProfileRequest,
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
const FORGOT_PASSWORD_SUCCESS_MESSAGE =
  'Đã gửi hướng dẫn đặt lại mật khẩu tới email của bạn. Vui lòng kiểm tra hộp thư (hiệu lực 15 phút).';

const VALID_PERMISSIONS = new Set<string>(PERMISSIONS);

export function hashSecurityToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

function toAuthUser(user: {
  id: string;
  slug: string;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'EDITOR';
  permissions: string[];
  avatarUrl: string | null;
  phone: string | null;
  dateOfBirth: Date | null;
  profileCompleted: boolean;
  isActive: boolean;
}): AuthUser {
  return {
    id: user.id,
    slug: user.slug,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    permissions: user.permissions.filter((item): item is Permission => VALID_PERMISSIONS.has(item)),
    avatarUrl: user.avatarUrl,
    phone: user.phone,
    dateOfBirth: user.dateOfBirth ? user.dateOfBirth.toISOString().slice(0, 10) : null,
    profileCompleted: user.profileCompleted,
    isActive: user.isActive,
  };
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
        slug: true,
        email: true,
        fullName: true,
        role: true,
        permissions: true,
        avatarUrl: true,
        phone: true,
        dateOfBirth: true,
        profileCompleted: true,
        isActive: true,
        tokenVersion: true,
        passwordHash: true,
      },
    });

    if (!user || !user.passwordHash) {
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
      user: toAuthUser(user),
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

    if (!user) {
      throw new NotFoundException('Email này không tồn tại trong hệ thống CMS.');
    }

    if (!user.isActive) {
      throw new ForbiddenException(
        'Tài khoản gắn với email này hiện đang bị khóa. Vui lòng liên hệ Quản lý.'
      );
    }

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = hashSecurityToken(rawToken);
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

    return { message: FORGOT_PASSWORD_SUCCESS_MESSAGE };
  }

  async resetPassword(input: ResetPasswordRequest, clientIp: string): Promise<{ message: string }> {
    const rateKey = `reset:${clientIp}`;
    this.rateLimit.assertNotRateLimited(rateKey);

    const tokenHash = hashSecurityToken(input.token);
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

  async activateAccount(
    input: ActivateAccountRequest,
    clientIp: string
  ): Promise<{ message: string; email: string }> {
    const rateKey = `activate:${clientIp}`;
    this.rateLimit.assertNotRateLimited(rateKey);

    const tokenHash = hashSecurityToken(input.token);
    const now = new Date();

    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            email: true,
          },
        },
      },
    });

    if (!record || record.usedAt !== null || record.expiresAt <= now) {
      this.rateLimit.recordFailure(rateKey);
      throw new BadRequestException('Liên kết kích hoạt tài khoản không hợp lệ hoặc đã hết hạn.');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: record.user.id },
        data: {
          passwordHash,
          isActive: true,
          tokenVersion: { increment: 1 },
        },
      });

      await tx.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: now },
      });
    });

    this.rateLimit.reset(rateKey);
    return {
      message: 'Kích hoạt tài khoản thành công. Bạn có thể đăng nhập ngay.',
      email: record.user.email,
    };
  }

  async changePassword(
    userId: string,
    input: ChangePasswordRequest
  ): Promise<{ message: string; accessToken: string }> {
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

    if (!user || !user.isActive || !user.passwordHash) {
      throw new UnauthorizedException('Tài khoản không tồn tại hoặc đã bị khóa.');
    }

    const matches = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!matches) {
      this.rateLimit.recordFailure(rateKey);
      throw new BadRequestException('Mật khẩu hiện tại không đúng.');
    }

    this.rateLimit.reset(rateKey);

    const passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_COST);
    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        tokenVersion: { increment: 1 },
      },
      select: {
        id: true,
        tokenVersion: true,
      },
    });

    // Cấp token mới cho phiên hiện tại để không bị 401 ở request kế tiếp, trong khi vẫn vô hiệu các phiên cũ khác
    const accessToken = await this.jwtService.signAsync({
      sub: updated.id,
      tv: updated.tokenVersion,
    });

    return { message: 'Đổi mật khẩu thành công.', accessToken };
  }

  async completeProfile(userId: string, input: CompleteProfileRequest): Promise<{ user: AuthUser }> {
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(input.fullName ? { fullName: input.fullName } : {}),
        avatarUrl: input.avatarUrl,
        phone: input.phone,
        dateOfBirth: new Date(`${input.dateOfBirth}T00:00:00.000Z`),
        profileCompleted: true,
      },
      select: {
        id: true,
        slug: true,
        email: true,
        fullName: true,
        role: true,
        permissions: true,
        avatarUrl: true,
        phone: true,
        dateOfBirth: true,
        profileCompleted: true,
        isActive: true,
      },
    });

    return { user: toAuthUser(updated) };
  }

  async updateProfile(userId: string, input: UpdateProfileRequest): Promise<{ user: AuthUser }> {
    const data: {
      fullName: string;
      avatarUrl?: string | null;
      phone?: string | null;
      dateOfBirth?: Date | null;
      profileCompleted?: boolean;
    } = {
      fullName: input.fullName,
    };

    if (input.avatarUrl !== undefined) {
      data.avatarUrl = input.avatarUrl;
    }
    if (input.phone !== undefined) {
      data.phone = input.phone;
    }
    if (input.dateOfBirth !== undefined) {
      data.dateOfBirth = input.dateOfBirth ? new Date(`${input.dateOfBirth}T00:00:00.000Z`) : null;
    }
    if (input.avatarUrl && input.phone && input.dateOfBirth) {
      data.profileCompleted = true;
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        slug: true,
        email: true,
        fullName: true,
        role: true,
        permissions: true,
        avatarUrl: true,
        phone: true,
        dateOfBirth: true,
        profileCompleted: true,
        isActive: true,
      },
    });

    return { user: toAuthUser(updated) };
  }
}
