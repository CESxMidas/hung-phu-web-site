import { type ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Permission, UserRole } from '@hungphu/shared';
import { PermissionsGuard } from './permissions.guard';

function createContext(role: UserRole, permissions: Permission[]): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({
        user: {
          id: 'u-1',
          slug: 'u-1',
          email: 'u@hungphu.vn',
          fullName: 'User',
          role,
          permissions,
          profileCompleted: true,
          isActive: true,
        },
      }),
    }),
  } as unknown as ExecutionContext;
}

describe('PermissionsGuard', () => {
  let reflector: Reflector;
  let guard: PermissionsGuard;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new PermissionsGuard(reflector);
  });

  it('always allows ADMIN regardless of permissions array', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['MANAGE_POSTS', 'MANAGE_BRANDS']);
    expect(guard.canActivate(createContext('ADMIN', []))).toBe(true);
  });

  it('allows EDITOR who has all required permissions', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['MANAGE_POSTS']);
    expect(guard.canActivate(createContext('EDITOR', ['MANAGE_POSTS', 'MANAGE_MEDIA']))).toBe(true);
  });

  it('blocks EDITOR missing required permission with 403', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['MANAGE_BRANDS']);
    expect(() => guard.canActivate(createContext('EDITOR', ['MANAGE_POSTS']))).toThrow(
      ForbiddenException
    );
  });
});
