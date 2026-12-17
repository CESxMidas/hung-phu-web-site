import { type INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { UserRole } from '@hungphu/shared';
import { AuthGuard } from '../auth/guards/auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ACCESS_TOKEN_COOKIE_NAME } from '../common/cookies';
import { PrismaService } from '../prisma/prisma.service';
import { AdminContactsController } from './contacts.controller';
import { ContactsService } from './contacts.service';

describe('AdminContactsController RBAC & Security', () => {
  const mockJwtService = {
    verifyAsync: jest.fn(),
  };

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
    },
  };

  const mockContactsService = {
    findAllAdmin: jest.fn(),
    updateStatus: jest.fn(),
    retryEmail: jest.fn(),
    removeById: jest.fn(),
  };

  let app: INestApplication;
  let currentUser: {
    id: string;
    role: UserRole;
    permissions: string[];
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AdminContactsController],
      providers: [
        { provide: ContactsService, useValue: mockContactsService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: PrismaService, useValue: mockPrisma },
        AuthGuard,
        RolesGuard,
        PermissionsGuard,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    currentUser = {
      id: '00000000-0000-4000-8000-000000000010',
      role: 'EDITOR',
      permissions: ['MANAGE_CONTACTS'],
    };

    mockJwtService.verifyAsync.mockImplementation(async () => ({
      sub: currentUser.id,
      tv: 0,
    }));

    mockPrisma.user.findUnique.mockImplementation(async () => ({
      id: currentUser.id,
      slug: 'staff',
      email: 'staff@hungphu.vn',
      fullName: 'Staff User',
      role: currentUser.role,
      permissions: currentUser.permissions,
      avatarUrl: null,
      phone: null,
      dateOfBirth: null,
      profileCompleted: true,
      isActive: true,
      tokenVersion: 0,
    }));
  });

  it('returns 401 when unauthenticated', async () => {
    await request(app.getHttpServer()).get('/admin/contacts').expect(401);
  });

  it('forbids EDITOR without MANAGE_CONTACTS permission', async () => {
    currentUser.permissions = ['MANAGE_POSTS'];
    await request(app.getHttpServer())
      .get('/admin/contacts')
      .set('Cookie', [`${ACCESS_TOKEN_COOKIE_NAME}=valid`])
      .expect(403);
  });

  it('allows EDITOR with MANAGE_CONTACTS to list contacts but forbids DELETE (ADMIN only)', async () => {
    mockContactsService.findAllAdmin.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 12,
      totalPages: 1,
    });

    await request(app.getHttpServer())
      .get('/admin/contacts')
      .set('Cookie', [`${ACCESS_TOKEN_COOKIE_NAME}=valid`])
      .expect(200);

    await request(app.getHttpServer())
      .delete('/admin/contacts/00000000-0000-4000-8000-000000000099')
      .set('Cookie', [`${ACCESS_TOKEN_COOKIE_NAME}=valid`])
      .expect(403);
  });

  it('allows ADMIN to delete a contact', async () => {
    currentUser.role = 'ADMIN';
    currentUser.permissions = [];
    mockContactsService.removeById.mockResolvedValue({
      message: 'Contact deleted successfully',
    });

    await request(app.getHttpServer())
      .delete('/admin/contacts/00000000-0000-4000-8000-000000000099')
      .set('Cookie', [`${ACCESS_TOKEN_COOKIE_NAME}=valid`])
      .expect(200);
  });
});
