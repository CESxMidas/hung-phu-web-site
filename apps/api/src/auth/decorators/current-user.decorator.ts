import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthUser } from '@hungphu/shared';
import type { Request } from 'express';

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser | undefined => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    return request.user;
  }
);
