import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PERMISSIONS, type Permission } from '@hungphu/shared';
import { ACCESS_TOKEN_COOKIE_NAME, parseCookieHeader } from '../../common/cookies';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthenticatedRequest } from '../decorators/current-user.decorator';

const VALID_PERMISSIONS = new Set<string>(PERMISSIONS);

function toPermissions(values: string[] | undefined): Permission[] {
  if (!values) {
    return [];
  }
  return values.filter((item): item is Permission => VALID_PERMISSIONS.has(item));
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const cookies = parseCookieHeader(request.headers.cookie);
    const token = cookies[ACCESS_TOKEN_COOKIE_NAME];

    if (!token) {
      throw new UnauthorizedException('Authentication cookie is missing');
    }

    let userId: string | undefined;
    let tokenVersion: unknown;
    try {
      const payload = await this.jwtService.verifyAsync<{ sub?: string; tv?: unknown }>(token);
      userId = payload.sub;
      tokenVersion = payload.tv;
    } catch {
      throw new UnauthorizedException('Invalid or expired authentication token');
    }

    if (!userId) {
      throw new UnauthorizedException('Invalid authentication token payload');
    }

    // Luôn kiểm tra trạng thái và tokenVersion từ DB để vô hiệu hóa phiên cũ ngay lập tức
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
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
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Account is inactive or not found');
    }

    if (typeof tokenVersion !== 'number' || tokenVersion !== user.tokenVersion) {
      throw new UnauthorizedException('Session has been revoked');
    }

    request.user = {
      id: user.id,
      slug: user.slug,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      permissions: toPermissions(user.permissions),
      avatarUrl: user.avatarUrl ?? null,
      phone: user.phone ?? null,
      dateOfBirth: user.dateOfBirth ? user.dateOfBirth.toISOString().slice(0, 10) : null,
      profileCompleted: user.profileCompleted,
      isActive: user.isActive,
    };
    return true;
  }
}
