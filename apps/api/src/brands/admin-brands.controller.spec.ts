import { type INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ACCESS_TOKEN_COOKIE_NAME } from '../common/cookies';
import { PrismaService } from '../prisma/prisma.service';
import { AdminBrandsController } from './brands.controller';
import { BrandsService } from './brands.service';

describe('AdminBrandsController (auth, RBAC & strict validation)', () => {
  const brandId = '00000000-0000-4000-8000-000000000010';
  const mockBrandsService = {
    findAllAdmin: jest.fn().mockResolvedValue([{ id: brandId, slug: 'lomora-coffee', descriptionVi: 'Full' }]),
    findAllAdminOptions: jest.fn().mockResolvedValue([
      {
        id: brandId,
        slug: 'lomora-coffee',
        nameVi: 'Cà phê Lomora',
        nameEn: 'Lomora Coffee',
        isActive: true,
        scheduledAt: null,
      },
    ]),
    create: jest.fn().mockResolvedValue({ id: brandId, slug: 'new-eco', nameVi: 'Mới' }),
    updateById: jest.fn().mockResolvedValue({ id: brandId, slug: 'lomora-coffee', nameVi: 'Updated' }),
    submitReview: jest.fn().mockResolvedValue({ id: brandId, status: 'PENDING_REVIEW' }),
    reviewById: jest.fn().mockResolvedValue({ id: brandId, status: 'PUBLISHED' }),
    unpublishById: jest.fn().mockResolvedValue({ id: brandId, status: 'DRAFT' }),
    toggleVisibilityById: jest.fn().mockResolvedValue({ id: brandId, isActive: false }),
    reorder: jest.fn().mockResolvedValue([]),
    removeById: jest.fn().mockResolvedValue({ message: 'Brand soft-deleted successfully' }),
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

  it('returns 401 when unauthenticated', async () => {
    await request(app.getHttpServer()).get('/admin/brands').expect(401);
    await request(app.getHttpServer())
      .patch(`/admin/brands/${brandId}`)
      .send({ nameVi: 'Updated' })
      .expect(401);
  });

  it('allows ADMIN and rejects slug field in PATCH with 400 Bad Request', async () => {
    mockJwtService.verifyAsync.mockResolvedValue({ sub: 'admin-1', tv: 0 });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@hungphu.vn',
      fullName: 'Admin',
      slug: 'admin',
      role: 'ADMIN',
      permissions: [],
      isActive: true,
      tokenVersion: 0,
      profileCompleted: true,
    });

    await request(app.getHttpServer())
      .get('/admin/brands')
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .expect(200);
    expect(mockBrandsService.findAllAdmin).toHaveBeenCalledTimes(1);

    await request(app.getHttpServer())
      .patch(`/admin/brands/${brandId}`)
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .send({ nameVi: 'Updated' })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/admin/brands/${brandId}`)
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .send({ nameVi: 'Updated', slug: 'forbidden-slug-change' })
      .expect(400);
  });

  it('allows EDITOR to list full brands and manage ecosystem routes, rejects slug change', async () => {
    mockJwtService.verifyAsync.mockResolvedValue({ sub: 'editor-1', tv: 0 });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'editor-1',
      email: 'editor@hungphu.vn',
      fullName: 'Editor',
      slug: 'editor',
      role: 'EDITOR',
      permissions: [],
      isActive: true,
      tokenVersion: 0,
      profileCompleted: true,
    });

    await request(app.getHttpServer())
      .get('/admin/brands')
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .expect(200);
    expect(mockBrandsService.findAllAdmin).toHaveBeenCalledTimes(1);

    await request(app.getHttpServer())
      .post('/admin/brands')
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .send({
        slug: 'eco-test',
        nameVi: 'Test',
        nameEn: 'Test',
        descriptionVi: 'Test',
        descriptionEn: 'Test',
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/admin/brands/${brandId}`)
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .send({ nameVi: 'Updated' })
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/admin/brands/${brandId}`)
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .expect(200);

    await request(app.getHttpServer())
      .post(`/admin/brands/${brandId}/review`)
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .send({ action: 'PUBLISH_NOW' })
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/admin/brands/${brandId}/visibility`)
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .send({ isActive: false })
      .expect(403);

    await request(app.getHttpServer())
      .patch('/admin/brands/reorder')
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .send({ items: [{ id: brandId, sortOrder: 1 }] })
      .expect(403);
  });
});
