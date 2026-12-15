import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser, CreateUserRequest, UpdateUserRequest } from '@hungphu/shared';
import bcrypt from 'bcryptjs';
import { BCRYPT_COST } from '../auth/auth.service';
import { PrismaService } from '../prisma/prisma.service';

const USER_PUBLIC_SELECT = {
  id: true,
  email: true,
  fullName: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const;

export type PublicUser = AuthUser & {
  createdAt: Date;
  updatedAt: Date;
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<PublicUser[]> {
    return this.prisma.user.findMany({
      select: USER_PUBLIC_SELECT,
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(input: CreateUserRequest): Promise<PublicUser> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('Email is already in use');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);

    return this.prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        fullName: input.fullName,
        role: input.role,
        isActive: input.isActive,
      },
      select: USER_PUBLIC_SELECT,
    });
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
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('User not found');
    }

    const data: {
      fullName?: string;
      role?: UpdateUserRequest['role'];
      isActive?: boolean;
      passwordHash?: string;
    } = {};

    if (input.fullName !== undefined) {
      data.fullName = input.fullName;
    }
    if (input.role !== undefined) {
      data.role = input.role;
    }
    if (input.isActive !== undefined) {
      data.isActive = input.isActive;
    }
    if (input.password !== undefined) {
      data.passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);
    }

    return this.prisma.user.update({
      where: { id: targetUserId },
      data,
      select: USER_PUBLIC_SELECT,
    });
  }
}
