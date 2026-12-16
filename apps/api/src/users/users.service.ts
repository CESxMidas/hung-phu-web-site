import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  type AuthUser,
  type CreateUserRequest,
  PERMISSIONS,
  type Permission,
  type UpdateUserRequest,
  type UserRole,
  type UserStatusFilter,
} from '@hungphu/shared';
import { hashSecurityToken } from '../auth/auth.service';
import { MailService } from '../common/mail.service';
import { slugifyVietnamese } from '../common/slug';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const INVITE_TOKEN_TTL_MS = 48 * 60 * 60 * 1000;
const VALID_PERMISSIONS = new Set<string>(PERMISSIONS);

const USER_SELECT = {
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
  passwordHash: true,
  createdAt: true,
  updatedAt: true,
} as const;

export type PublicUser = AuthUser & {
  hasPassword: boolean;
  createdAt: Date;
  updatedAt: Date;
};

function toPublicUser(row: {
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
  passwordHash: string | null;
  createdAt: Date;
  updatedAt: Date;
}): PublicUser {
  return {
    id: row.id,
    slug: row.slug,
    email: row.email,
    fullName: row.fullName,
    role: row.role,
    permissions: row.permissions.filter((item): item is Permission => VALID_PERMISSIONS.has(item)),
    avatarUrl: row.avatarUrl,
    phone: row.phone,
    dateOfBirth: row.dateOfBirth ? row.dateOfBirth.toISOString().slice(0, 10) : null,
    profileCompleted: row.profileCompleted,
    isActive: row.isActive,
    hasPassword: Boolean(row.passwordHash),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService
  ) {}

  async findAll(filters?: {
    search?: string;
    role?: UserRole;
    status?: UserStatusFilter;
  }): Promise<PublicUser[]> {
    const trimmed = filters?.search?.trim();
    const andConditions: Prisma.UserWhereInput[] = [];

    if (trimmed) {
      andConditions.push({
        OR: [
          { fullName: { contains: trimmed, mode: 'insensitive' } },
          { email: { contains: trimmed, mode: 'insensitive' } },
        ],
      });
    }

    if (filters?.role) {
      andConditions.push({ role: filters.role });
    }

    if (filters?.status === 'PENDING_ACTIVATION') {
      andConditions.push({ passwordHash: null });
    } else if (filters?.status === 'ACTIVE') {
      andConditions.push({ passwordHash: { not: null }, isActive: true });
    } else if (filters?.status === 'LOCKED') {
      andConditions.push({ passwordHash: { not: null }, isActive: false });
    }

    const rows = await this.prisma.user.findMany({
      where: andConditions.length > 0 ? { AND: andConditions } : undefined,
      select: USER_SELECT,
      orderBy: { createdAt: 'asc' },
    });

    return rows.map(toPublicUser);
  }

  async create(
    input: CreateUserRequest
  ): Promise<{ user: PublicUser; devInviteUrl?: string; mailSent: boolean }> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('Email is already in use');
    }

    const slug = await this.generateUniqueSlug(input.fullName);
    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = hashSecurityToken(rawToken);
    const expiresAt = new Date(Date.now() + INVITE_TOKEN_TTL_MS);

    const created = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          slug,
          email: normalizedEmail,
          passwordHash: null,
          fullName: input.fullName,
          role: input.role,
          permissions: input.role === 'ADMIN' ? [] : input.permissions,
          profileCompleted: input.role === 'ADMIN',
          isActive: true,
        },
        select: USER_SELECT,
      });

      await tx.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });

      return user;
    });

    const adminAppUrl = (process.env.ADMIN_APP_URL ?? 'http://localhost:3001').replace(/\/+$/, '');
    const inviteUrl = `${adminAppUrl}/activate?token=${encodeURIComponent(rawToken)}`;

    const { mailSent } = await this.deliverInviteEmail(created.email, created.fullName, inviteUrl);

    const isProd = process.env.NODE_ENV === 'production';
    return {
      user: toPublicUser(created),
      mailSent,
      ...(isProd ? {} : { devInviteUrl: inviteUrl }),
    };
  }

  async resendInvite(
    targetUserId: string
  ): Promise<{ message: string; devInviteUrl?: string; mailSent: boolean }> {
    const user = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        email: true,
        fullName: true,
        passwordHash: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.passwordHash) {
      throw new BadRequestException('Tài khoản đã được kích hoạt mật khẩu.');
    }

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = hashSecurityToken(rawToken);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + INVITE_TOKEN_TTL_MS);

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
    const inviteUrl = `${adminAppUrl}/activate?token=${encodeURIComponent(rawToken)}`;

    const { mailSent } = await this.deliverInviteEmail(user.email, user.fullName, inviteUrl);

    const isProd = process.env.NODE_ENV === 'production';
    return {
      message: mailSent
        ? 'Đã gửi lại liên kết kích hoạt tài khoản.'
        : 'Đã tạo liên kết kích hoạt mới (chưa gửi được email ở chế độ dev).',
      mailSent,
      ...(isProd ? {} : { devInviteUrl: inviteUrl }),
    };
  }

  private async deliverInviteEmail(
    to: string,
    fullName: string,
    inviteUrl: string
  ): Promise<{ mailSent: boolean }> {
    const isProd = process.env.NODE_ENV === 'production';
    try {
      await this.mailService.sendInviteEmail({ to, fullName, inviteUrl });
      return { mailSent: true };
    } catch (error) {
      if (isProd) {
        throw error;
      }
      // Ở môi trường dev (dùng Gmail ảo hoặc Resend sandbox), không ném 500 để vẫn copy được devInviteUrl
      this.logger.warn(
        `[DEV INVITE] Không gửi được email tới ${to}: ${error instanceof Error ? error.message : String(error)}`
      );
      return { mailSent: false };
    }
  }

  async update(
    targetUserId: string,
    input: UpdateUserRequest,
    actorUserId: string
  ): Promise<PublicUser> {
    if (targetUserId === actorUserId && input.isActive === false) {
      throw new BadRequestException('Cannot deactivate your own account');
    }

    const existing = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, role: true, isActive: true },
    });

    if (!existing) {
      throw new NotFoundException('User not found');
    }

    // Chặn khóa hoặc hạ quyền ADMIN cuối cùng đang hoạt động
    const isDeactivatingAdmin =
      existing.role === 'ADMIN' && existing.isActive && input.isActive === false;
    const isDemotingActiveAdmin =
      existing.role === 'ADMIN' && existing.isActive && input.role === 'EDITOR';

    if (isDeactivatingAdmin || isDemotingActiveAdmin) {
      const remainingActiveAdmins = await this.prisma.user.count({
        where: {
          role: 'ADMIN',
          isActive: true,
          id: { not: targetUserId },
        },
      });
      if (remainingActiveAdmins === 0) {
        throw new BadRequestException(
          'Không thể khóa hoặc hạ quyền Quản trị viên (ADMIN) cuối cùng đang hoạt động'
        );
      }
    }

    const data: {
      fullName?: string;
      role?: UpdateUserRequest['role'];
      permissions?: Permission[];
      isActive?: boolean;
    } = {};

    if (input.fullName !== undefined) {
      data.fullName = input.fullName;
    }
    if (input.role !== undefined) {
      data.role = input.role;
    }
    if (input.permissions !== undefined) {
      data.permissions = input.permissions;
    }
    if (input.isActive !== undefined) {
      data.isActive = input.isActive;
    }

    const updated = await this.prisma.user.update({
      where: { id: targetUserId },
      data,
      select: USER_SELECT,
    });

    return toPublicUser(updated);
  }

  private async generateUniqueSlug(fullName: string): Promise<string> {
    const base = slugifyVietnamese(fullName);
    let candidate = base;
    let suffix = 2;

    while (
      await this.prisma.user.findUnique({
        where: { slug: candidate },
        select: { id: true },
      })
    ) {
      candidate = `${base}-${suffix}`;
      suffix += 1;
    }

    return candidate;
  }
}
