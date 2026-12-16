import { type INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AuthGuard } from '../auth/guards/auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ACCESS_TOKEN_COOKIE_NAME } from '../common/cookies';
import { PrismaService } from '../prisma/prisma.service';
import { AdminPostsController } from './posts.controller';
import { PostsService } from './posts.service';

describe('AdminPostsController (RBAC & review)', () => {
  const postId = '00000000-0000-4000-8000-000000000020';
  const mockPostsService = {
    findAllAdmin: jest.fn().mockResolvedValue([{ id: postId, slug: 'tin-tuc-1' }]),
    reviewById: jest.fn().mockResolvedValue({ id: postId, status: 'PUBLISHED' }),
  };
  const mockJwtService = { verifyAsync: jest.fn() };
  const mockPrisma = { user: { findUnique: jest.fn() } };

  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AdminPostsController],
      providers: [
        AuthGuard,
        RolesGuard,
        PermissionsGuard,
        { provide: PostsService, useValue: mockPostsService },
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
    await request(app.getHttpServer()).get('/admin/posts').expect(401);
    await request(app.getHttpServer())
      .post(`/admin/posts/${postId}/review`)
      .send({ action: 'PUBLISH_NOW' })
      .expect(401);
  });

  it('forbids EDITOR from calling POST /admin/posts/:id/review', async () => {
    mockJwtService.verifyAsync.mockResolvedValue({ sub: 'editor-1', tv: 0 });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'editor-1',
      email: 'editor@hungphu.vn',
      fullName: 'Editor',
      slug: 'editor',
      role: 'EDITOR',
      permissions: ['MANAGE_POSTS'],
      isActive: true,
      tokenVersion: 0,
      profileCompleted: true,
    });

    await request(app.getHttpServer())
      .get('/admin/posts')
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .expect(200);

    await request(app.getHttpServer())
      .post(`/admin/posts/${postId}/review`)
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .send({ action: 'PUBLISH_NOW' })
      .expect(403);
  });

  it('allows ADMIN to review and publish a post', async () => {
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
      .post(`/admin/posts/${postId}/review`)
      .set('Cookie', `${ACCESS_TOKEN_COOKIE_NAME}=valid.jwt`)
      .send({ action: 'PUBLISH_NOW' })
      .expect(201);
  });
});
