import { type INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ACCESS_TOKEN_COOKIE_NAME } from '../common/cookies';
import { PrismaService } from '../prisma/prisma.service';
import { AdminBannersController } from './banners.controller';
import { BannersService } from './banners.service';

describe('AdminBannersController (RBAC & strict validation)', () => {
  const bannerId = '00000000-0000-4000-8000-000000000102';
  const mockBannersService = {
    findAllAdmin: jest.fn().mockResolvedValue([]),
    create: jest.fn().mockResolvedValue({ id: bannerId, sortOrder: 1 }),
    updateById: jest.fn().mockResolvedValue({ id: bannerId, isActive: false }),
    submitReview: jest.fn().mockResolvedValue({ id: bannerId, status: 'PENDING_REVIEW' }),
    reviewById: jest.fn().mockResolvedValue({ id: bannerId, status: 'PUBLISHED' }),
    unpublishById: jest.fn().mockResolvedValue({ id: bannerId, status: 'DRAFT' }),
    toggleVisibilityById: jest.fn().mockResolvedValue({ id: bannerId, isActive: false }),
    reorder: jest.fn().mockResolvedValue([]),
    removeById: jest.fn().mockResolvedValue({ message: 'Banner soft-deleted successfully' }),
  };
  const mockJwtService = { verifyAsync: jest.fn() };
  const mockPrisma = { user: { findUnique: jest.fn() } };

  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AdminBannersController],
      providers: [
        AuthGuard,
        RolesGuard,
        { provide: BannersService, useValue: mockBannersService },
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

  it('rejects unauthenticated requests with 401', async () => {
    await request(app.getHttpServer()).get('/admin/banners').expect(401);
  });

  it('allows EDITOR to manage banners and rejects unsafe javascript: URL with 400', async () => {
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
      .get('/admin/banners')
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .expect(200);

    await request(app.getHttpServer())
      .post('/admin/banners')
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .send({
        imageUrlVi: 'https://res.cloudinary.com/demo/image/upload/v1/banner.webp',
        titleVi: 'Banner mới',
        titleEn: 'New Banner',
        ctaHref: 'javascript:alert(1)',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/admin/banners')
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .send({
        imageUrlVi: 'https://res.cloudinary.com/demo/image/upload/v1/banner.webp',
        titleVi: 'Banner mới',
        titleEn: 'New Banner',
        ctaHref: '/vi/he-sinh-thai',
      })
      .expect(201);

    await request(app.getHttpServer())
      .delete(`/admin/banners/${bannerId}`)
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .expect(200);

    await request(app.getHttpServer())
      .post(`/admin/banners/${bannerId}/review`)
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .send({ action: 'PUBLISH_NOW' })
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/admin/banners/${bannerId}/visibility`)
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .send({ isActive: false })
      .expect(403);
  });
});
