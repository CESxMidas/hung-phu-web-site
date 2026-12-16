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

  it('allows EDITOR with only MANAGE_POSTS to GET compact BrandOption list, and forbids write routes with 403', async () => {
    mockJwtService.verifyAsync.mockResolvedValue({ sub: 'editor-posts', tv: 0 });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'editor-posts',
      email: 'editor-posts@hungphu.vn',
      fullName: 'Editor Posts',
      slug: 'editor-posts',
      role: 'EDITOR',
      permissions: ['MANAGE_POSTS'],
      isActive: true,
      tokenVersion: 0,
      profileCompleted: true,
    });

    const res = await request(app.getHttpServer())
      .get('/admin/brands')
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .expect(200);

    expect(mockBrandsService.findAllAdminOptions).toHaveBeenCalledTimes(1);
    expect(mockBrandsService.findAllAdmin).not.toHaveBeenCalled();
    expect(res.body).toEqual([
      {
        id: brandId,
        slug: 'lomora-coffee',
        nameVi: 'Cà phê Lomora',
        nameEn: 'Lomora Coffee',
        isActive: true,
        scheduledAt: null,
      },
    ]);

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
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/admin/brands/${brandId}`)
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .send({ nameVi: 'Updated' })
      .expect(403);

    await request(app.getHttpServer())
      .delete(`/admin/brands/${brandId}`)
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .expect(403);
  });

  it('rejects EDITOR lacking both MANAGE_BRANDS and MANAGE_POSTS with 403 on GET /admin/brands', async () => {
    mockJwtService.verifyAsync.mockResolvedValue({ sub: 'editor-other', tv: 0 });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'editor-other',
      email: 'other@hungphu.vn',
      fullName: 'Other',
      slug: 'other',
      role: 'EDITOR',
      permissions: ['MANAGE_CONTACTS'],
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
