import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ACCESS_TOKEN_COOKIE_NAME, parseCookieHeader } from '../../common/cookies';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthenticatedRequest } from '../decorators/current-user.decorator';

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
        email: true,
        fullName: true,
        role: true,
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
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      isActive: user.isActive,
    };
    return true;
  }
}
