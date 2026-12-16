import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '@hungphu/shared';
import type { ContentEventsService } from '../common/content-events.service';
import type { PrismaService } from '../prisma/prisma.service';
import { PostsService } from './posts.service';

describe('PostsService', () => {
  const mockContentEvents = {
    notify: jest.fn(),
  } as unknown as ContentEventsService;
  const adminActor: AuthUser = {
    id: '00000000-0000-4000-8000-000000000001',
    slug: 'admin',
    email: 'admin@hungphu.vn',
    fullName: 'Admin',
    role: 'ADMIN',
    permissions: [],
    isActive: true,
    profileCompleted: true,
  };

  const editorActor: AuthUser = {
    id: '00000000-0000-4000-8000-000000000002',
    slug: 'editor',
    email: 'editor@hungphu.vn',
    fullName: 'Editor',
    role: 'EDITOR',
    permissions: ['MANAGE_POSTS'],
    isActive: true,
    profileCompleted: true,
  };

  const mockPrisma = {
    post: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    brand: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
    },
  } as unknown as PrismaService;

  let service: PostsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new PostsService(mockPrisma, mockContentEvents);
  });

  it('findPublicAll filters PUBLISHED posts whose publishedAt and scheduledAt are <= now', async () => {
    (mockPrisma.post.findMany as jest.Mock).mockResolvedValue([]);

    await service.findPublicAll({ limit: 3 });

    expect(mockPrisma.post.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: 'PUBLISHED',
          AND: expect.arrayContaining([
            { OR: [{ publishedAt: null }, { publishedAt: { lte: expect.any(Date) } }] },
            { OR: [{ scheduledAt: null }, { scheduledAt: { lte: expect.any(Date) } }] },
            {
              OR: [
                { brandId: null },
                {
                  brand: {
                    isActive: true,
                    deletedAt: null,
                    OR: [{ scheduledAt: null }, { scheduledAt: { lte: expect.any(Date) } }],
                  },
                },
              ],
            },
          ]),
        }),
        take: 3,
      })
    );
  });

  it('findPublicAll & findPublicBySlug sanitize brand to null when brand is absent or non-public (Policy A)', async () => {
    (mockPrisma.post.findMany as jest.Mock).mockResolvedValue([
      {
        id: 'p-general',
        slug: 'tin-chung',
        brand: null,
      },
      {
        id: 'p-public-brand',
        slug: 'tin-lomora',
        brand: {
          id: 'b-1',
          slug: 'lomora-coffee',
          nameVi: 'Cà phê Lomora',
          nameEn: 'Lomora Coffee',
          isActive: true,
          deletedAt: null,
          scheduledAt: null,
        },
      },
    ]);

    const list = await service.findPublicAll();
    expect(list[0]?.brand).toBeNull();
    expect(list[1]?.brand).toEqual({
      id: 'b-1',
      slug: 'lomora-coffee',
      nameVi: 'Cà phê Lomora',
      nameEn: 'Lomora Coffee',
    });
  });

  it('findPublicBySlug throws NotFoundException when post is unpublished or scheduled in future', async () => {
    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValue(null);

    await expect(service.findPublicBySlug('future-post')).rejects.toThrow(NotFoundException);
  });

  it('rejects EDITOR attempting to create a PUBLISHED post or set scheduledAt', async () => {
    await expect(
      service.create(
        {
          slug: 'bai-viet-moi',
          titleVi: 'Bài viết mới',
          titleEn: 'New Post',
          contentVi: 'Nội dung bài viết tiếng Việt đủ dài.',
          contentEn: 'English post content long enough.',
          status: 'PUBLISHED',
        },
        editorActor
      )
    ).rejects.toThrow(ForbiddenException);

    await expect(
      service.create(
        {
          slug: 'bai-viet-hen-lich',
          titleVi: 'Bài viết hẹn lịch',
          titleEn: 'Scheduled Post',
          contentVi: 'Nội dung bài viết tiếng Việt đủ dài.',
          contentEn: 'English post content long enough.',
          status: 'PENDING_REVIEW',
          scheduledAt: new Date(Date.now() + 3600_000).toISOString(),
        },
        editorActor
      )
    ).rejects.toThrow(ForbiddenException);
  });

  it('allows EDITOR to submit a post as PENDING_REVIEW', async () => {
    (mockPrisma.post.findUnique as jest.Mock).mockResolvedValue(null);
    (mockPrisma.post.create as jest.Mock).mockResolvedValue({
      id: 'post-1',
      status: 'PENDING_REVIEW',
    });

    const result = await service.create(
      {
        slug: 'tin-moi-hung-phu',
        titleVi: 'Tin mới Hưng Phú',
        titleEn: 'Hung Phu News',
        contentVi: 'Nội dung bài viết tiếng Việt đủ dài.',
        contentEn: 'English post content long enough.',
        status: 'PENDING_REVIEW',
      },
      editorActor
    );

    expect(result).toEqual({ id: 'post-1', status: 'PENDING_REVIEW' });
    expect(mockContentEvents.notify).toHaveBeenCalledWith('posts');
    expect(mockPrisma.post.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          authorId: editorActor.id,
          status: 'PENDING_REVIEW',
          publishedAt: null,
          scheduledAt: null,
        }),
      })
    );
  });

  it('reviewById schedules future posts and rejects past schedule times', async () => {
    const postId = '00000000-0000-4000-8000-000000000099';
    (mockPrisma.post.findUnique as jest.Mock).mockResolvedValue({ id: postId });

    await expect(
      service.reviewById(postId, {
        action: 'SCHEDULE',
        scheduledAt: new Date(Date.now() - 60_000).toISOString(),
      })
    ).rejects.toThrow(BadRequestException);

    const futureIso = new Date(Date.now() + 86_400_000).toISOString();
    (mockPrisma.post.update as jest.Mock).mockResolvedValue({
      id: postId,
      status: 'PUBLISHED',
      scheduledAt: new Date(futureIso),
    });

    await service.reviewById(postId, {
      action: 'SCHEDULE',
      scheduledAt: futureIso,
    });

    expect(mockPrisma.post.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: postId },
        data: expect.objectContaining({
          status: 'PUBLISHED',
          scheduledAt: expect.any(Date),
          publishedAt: expect.any(Date),
        }),
      })
    );
  });

  it('removeById allows EDITOR only on own DRAFT posts, and ADMIN on any post', async () => {
    const postId = '00000000-0000-4000-8000-000000000055';
    (mockPrisma.post.findUnique as jest.Mock).mockResolvedValueOnce({
      id: postId,
      status: 'PUBLISHED',
      authorId: editorActor.id,
    });
    await expect(service.removeById(postId, editorActor)).rejects.toThrow(ForbiddenException);

    (mockPrisma.post.findUnique as jest.Mock).mockResolvedValueOnce({
      id: postId,
      status: 'DRAFT',
      authorId: editorActor.id,
    });
    (mockPrisma.post.delete as jest.Mock).mockResolvedValueOnce({ id: postId });
    await expect(service.removeById(postId, editorActor)).resolves.toEqual({
      message: 'Post deleted permanently',
    });

    (mockPrisma.post.findUnique as jest.Mock).mockResolvedValueOnce({
      id: postId,
      status: 'PUBLISHED',
      authorId: editorActor.id,
    });
    (mockPrisma.post.delete as jest.Mock).mockResolvedValueOnce({ id: postId });
    await expect(service.removeById(postId, adminActor)).resolves.toEqual({
      message: 'Post deleted permanently',
    });
    expect(mockContentEvents.notify).toHaveBeenCalledWith('posts');
  });
});
