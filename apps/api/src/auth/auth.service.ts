import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AuthUser, LoginRequest } from '@hungphu/shared';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { LoginRateLimitService } from './login-rate-limit.service';

export const BCRYPT_COST = 12;

// Mã băm giả hợp lệ dùng khi không tìm thấy email để tránh chênh lệch thời gian phản hồi
const DUMMY_BCRYPT_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO6V6uP9e6q7r5H9w0lQ2o9e8x7y6z5aW';
const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly rateLimit: LoginRateLimitService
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

    const accessToken = await this.jwtService.signAsync({ sub: user.id });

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
}
