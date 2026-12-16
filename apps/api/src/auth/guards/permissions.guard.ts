import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Permission } from '@hungphu/shared';
import type { AuthenticatedRequest } from '../decorators/current-user.decorator';
import { ANY_PERMISSIONS_KEY, PERMISSIONS_KEY } from '../decorators/permissions.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredAll = this.reflector.getAllAndOverride<Permission[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const requiredAny = this.reflector.getAllAndOverride<Permission[]>(ANY_PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const hasAllConstraint = Boolean(requiredAll && requiredAll.length > 0);
    const hasAnyConstraint = Boolean(requiredAny && requiredAny.length > 0);

    if (!hasAllConstraint && !hasAnyConstraint) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Insufficient permissions');
    }

    if (user.role === 'ADMIN') {
      return true;
    }

    const granted = new Set(user.permissions);

    if (hasAllConstraint && !requiredAll!.every((perm) => granted.has(perm))) {
      throw new ForbiddenException('Insufficient permissions');
    }

    if (hasAnyConstraint && !requiredAny!.some((perm) => granted.has(perm))) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}
