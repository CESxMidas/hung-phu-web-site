import { type INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AuthGuard } from '../auth/guards/auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ACCESS_TOKEN_COOKIE_NAME } from '../common/cookies';
import { PrismaService } from '../prisma/prisma.service';
import { AdminBrandsController } from './brands.controller';
import { BrandsService } from './brands.service';

describe('AdminBrandsController (auth & RBAC)', () => {
  const brandId = '00000000-0000-4000-8000-000000000010';
  const mockBrandsService = {
    findAllAdmin: jest.fn().mockResolvedValue([{ id: brandId, slug: 'lomora-coffee' }]),
    create: jest.fn().mockResolvedValue({ id: brandId, slug: 'new-eco', nameVi: 'Mới' }),
    updateById: jest.fn().mockResolvedValue({ id: brandId, slug: 'lomora-coffee', nameVi: 'Updated' }),
    reorder: jest.fn().mockResolvedValue([]),
    removeById: jest.fn().mockResolvedValue({ deleted: true, id: brandId }),
  };
  const mockJwtService = {
    verifyAsync: jest.fn(),
  };
  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
    },
  };

  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AdminBrandsController],
      providers: [
        AuthGuard,
        RolesGuard,
        PermissionsGuard,
        { provide: BrandsService, useValue: mockBrandsService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns 401 for GET /admin/brands and PATCH /admin/brands/:id when unauthenticated', async () => {
    await request(app.getHttpServer()).get('/admin/brands').expect(401);
    await request(app.getHttpServer())
      .patch(`/admin/brands/${brandId}`)
      .send({ nameVi: 'Updated' })
      .expect(401);
  });

  it('allows ADMIN on GET /admin/brands and PATCH /admin/brands/:id', async () => {
    mockJwtService.verifyAsync.mockResolvedValue({ sub: 'admin-1', tv: 0 });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@hungphu.vn',
      fullName: 'Admin',
      role: 'ADMIN',
      isActive: true,
      tokenVersion: 0,
    });

    await request(app.getHttpServer())
      .get('/admin/brands')
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/admin/brands/${brandId}`)
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .send({ nameVi: 'Updated' })
      .expect(200);
  });

  it('allows EDITOR with MANAGE_BRANDS and rejects EDITOR without it', async () => {
    mockJwtService.verifyAsync.mockResolvedValue({ sub: 'editor-1', tv: 0 });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'editor-1',
      email: 'editor@hungphu.vn',
      fullName: 'Editor',
      slug: 'editor',
      role: 'EDITOR',
      permissions: ['MANAGE_BRANDS'],
      isActive: true,
      tokenVersion: 0,
      profileCompleted: true,
    });

    await request(app.getHttpServer())
      .get('/admin/brands')
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/admin/brands/${brandId}`)
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .send({ nameVi: 'Updated' })
      .expect(200);

    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'editor-2',
      email: 'editor2@hungphu.vn',
      fullName: 'Editor 2',
      slug: 'editor-2',
      role: 'EDITOR',
      permissions: ['MANAGE_POSTS'],
      isActive: true,
      tokenVersion: 0,
      profileCompleted: true,
    });

    await request(app.getHttpServer())
      .get('/admin/brands')
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .expect(403);
  });
});
