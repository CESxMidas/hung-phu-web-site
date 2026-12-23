import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { type AuthUser, UpdatePostRequestSchema } from '@hungphu/shared';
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

  const otherEditorId = '00000000-0000-4000-8000-000000000003';

  function makePostRecord(overrides: Record<string, unknown> = {}) {
    return {
      id: '00000000-0000-4000-8000-000000000055',
      slug: 'tin-hung-phu',
      titleVi: 'Tiêu đề gốc VI',
      titleEn: 'Original Title EN',
      excerptVi: 'Tóm tắt VI',
      excerptEn: 'Excerpt EN',
      contentVi: 'Nội dung gốc tiếng Việt dài hơn mười ký tự.',
      contentEn: 'Original English content longer than ten chars.',
      thumbnailUrl: null,
      status: 'DRAFT' as const,
      isActive: true,
      rejectionReason: null,
      autoReturnedReason: null,
      submittedAt: null,
      reviewExpiresAt: null,
      publishedAt: null,
      scheduledAt: null,
      authorId: otherEditorId,
      updatedById: otherEditorId,
      brandId: null,
      version: 1,
      deletedAt: null,
      createdAt: new Date('2026-12-16T00:00:00Z'),
      updatedAt: new Date('2026-12-16T00:00:00Z'),
      author: { id: otherEditorId, fullName: 'Other Editor', slug: 'other-editor' },
      brand: null,
      draft: null,
      ...overrides,
    };
  }

  const tx = {
    post: {
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      findUnique: jest.fn(),
    },
    postDraft: {
      create: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
    },
    postRevision: {
      create: jest.fn(),
    },
  };

  const mockPrisma = {
    post: {
      count: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    postDraft: {
      create: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
    },
    postRevision: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
    },
    brand: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
    },
    $transaction: jest.fn(async (cb: (client: typeof tx) => Promise<unknown>) => cb(tx)),
  } as unknown as PrismaService;

  let service: PostsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new PostsService(mockPrisma, mockContentEvents);
  });

  it('findPublicAll filters PUBLISHED, non-deleted posts, enforces Policy A and paginates', async () => {
    (mockPrisma.post.count as jest.Mock).mockResolvedValue(0);
    (mockPrisma.post.findMany as jest.Mock).mockResolvedValue([]);

    const res = await service.findPublicAll({ limit: 3 });

    expect(res).toEqual({
      items: [],
      total: 0,
      page: 1,
      pageSize: 3,
      totalPages: 1,
    });

    expect(mockPrisma.post.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          deletedAt: null,
          status: 'PUBLISHED',
          AND: expect.arrayContaining([
            { OR: [{ publishedAt: null }, { publishedAt: { lte: expect.any(Date) } }] },
            { OR: [{ scheduledAt: null }, { scheduledAt: { lte: expect.any(Date) } }] },
            {
              OR: [
                { brandId: null },
                {
                  brand: {
                    status: 'PUBLISHED',
                    isActive: true,
                    deletedAt: null,
                    OR: [{ scheduledAt: null }, { scheduledAt: { lte: expect.any(Date) } }],
                  },
                },
              ],
            },
          ]),
        }),
        skip: 0,
        take: 3,
      })
    );
  });

  it('findPublicAll clamps out-of-range page and escapes wildcard characters in q safely', async () => {
    (mockPrisma.post.count as jest.Mock).mockResolvedValue(15);
    (mockPrisma.post.findMany as jest.Mock).mockResolvedValue([]);

    const res = await service.findPublicAll({
      q: '  100%_test\\promo  ',
      page: 99,
      pageSize: 9,
    });

    expect(res.total).toBe(15);
    expect(res.totalPages).toBe(2);
    expect(res.page).toBe(2);
    expect(res.pageSize).toBe(9);
    expect(mockPrisma.post.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 9,
        take: 9,
        where: expect.objectContaining({
          AND: expect.arrayContaining([
            {
              OR: [
                { titleVi: { contains: '100\\%\\_test\\\\promo', mode: 'insensitive' } },
                { titleEn: { contains: '100\\%\\_test\\\\promo', mode: 'insensitive' } },
                { excerptVi: { contains: '100\\%\\_test\\\\promo', mode: 'insensitive' } },
                { excerptEn: { contains: '100\\%\\_test\\\\promo', mode: 'insensitive' } },
              ],
            },
          ]),
        }),
      })
    );
  });

  it('findPublicAll sanitizes brand to null when brand is absent or non-public', async () => {
    (mockPrisma.post.count as jest.Mock).mockResolvedValue(2);
    (mockPrisma.post.findMany as jest.Mock).mockResolvedValue([
      { id: 'p-1', slug: 'chung', brand: null },
      {
        id: 'p-2',
        slug: 'lomora',
        brand: {
          id: 'b-1',
          slug: 'lomora-coffee',
          nameVi: 'Cà phê Lomora',
          nameEn: 'Lomora Coffee',
          status: 'PUBLISHED',
          isActive: true,
          deletedAt: null,
          scheduledAt: null,
        },
      },
    ]);

    const res = await service.findPublicAll();
    expect(res.items[0]?.brand).toBeNull();
    expect(res.items[1]?.brand).toEqual({
      id: 'b-1',
      slug: 'lomora-coffee',
      nameVi: 'Cà phê Lomora',
      nameEn: 'Lomora Coffee',
    });
  });

  it('findPublicBySlug throws NotFoundException when missing or unpublished', async () => {
    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValue(null);
    await expect(service.findPublicBySlug('future-post')).rejects.toThrow(NotFoundException);
  });

  it('rejects EDITOR attempting to create PUBLISHED post, allows proposing future scheduledAt on DRAFT/PENDING_REVIEW', async () => {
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

    const future = new Date(Date.now() + 3600_000);
    (mockPrisma.post.findUnique as jest.Mock).mockResolvedValue(null);
    const createdScheduled = makePostRecord({
      slug: 'bai-viet-hen-lich',
      status: 'PENDING_REVIEW',
      authorId: editorActor.id,
      scheduledAt: future,
      reviewExpiresAt: future,
    });
    tx.post.create.mockResolvedValueOnce(createdScheduled);

    const created = await service.create(
      {
        slug: 'bai-viet-hen-lich',
        titleVi: 'Bài viết hẹn lịch',
        titleEn: 'Scheduled Post',
        contentVi: 'Nội dung bài viết tiếng Việt đủ dài.',
        contentEn: 'English post content long enough.',
        status: 'PENDING_REVIEW',
        scheduledAt: future.toISOString(),
      },
      editorActor
    );

    expect(created.status).toBe('PENDING_REVIEW');
    expect(tx.post.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'PENDING_REVIEW',
          scheduledAt: future,
          reviewExpiresAt: future,
        }),
      })
    );

    await expect(
      service.create(
        {
          slug: 'bai-viet-qua-khu',
          titleVi: 'Bài quá khứ',
          titleEn: 'Past Post',
          contentVi: 'Nội dung bài viết tiếng Việt đủ dài.',
          contentEn: 'English post content long enough.',
          status: 'PENDING_REVIEW',
          scheduledAt: new Date(Date.now() - 60_000).toISOString(),
        },
        editorActor
      )
    ).rejects.toThrow(BadRequestException);
  });

  it("allows EDITOR to edit another author's DRAFT/PENDING_REVIEW post", async () => {
    const existing = makePostRecord({ status: 'PENDING_REVIEW', authorId: otherEditorId, version: 2 });
    const updated = makePostRecord({
      status: 'PENDING_REVIEW',
      authorId: otherEditorId,
      titleVi: 'Tiêu đề sửa bởi Editor khác',
      version: 3,
    });

    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(existing);
    tx.post.updateMany.mockResolvedValueOnce({ count: 1 });
    tx.post.findUnique.mockResolvedValueOnce(updated);

    const res = await service.updateById(
      existing.id,
      { version: 2, titleVi: 'Tiêu đề sửa bởi Editor khác' },
      editorActor
    );

    expect(tx.post.updateMany).toHaveBeenCalledWith({
      where: { id: existing.id, version: 2, deletedAt: null },
      data: expect.objectContaining({
        titleVi: 'Tiêu đề sửa bởi Editor khác',
        updatedById: editorActor.id,
        version: { increment: 1 },
      }),
    });
    expect(tx.postRevision.create).toHaveBeenCalledTimes(1);
    expect(res.version).toBe(3);
  });

  it('saves parallel post_drafts without mutating live post when EDITOR edits PUBLISHED post', async () => {
    const existing = makePostRecord({ status: 'PUBLISHED', version: 4, draft: null });
    const createdDraft = {
      id: 'draft-1',
      postId: existing.id,
      titleVi: 'Bản sửa mới VI',
      titleEn: existing.titleEn,
      excerptVi: existing.excerptVi,
      excerptEn: existing.excerptEn,
      contentVi: existing.contentVi,
      contentEn: existing.contentEn,
      thumbnailUrl: existing.thumbnailUrl,
      brandId: existing.brandId,
      status: 'DRAFT',
      rejectionReason: null,
      baseVersion: 4,
      version: 1,
      createdById: editorActor.id,
      updatedById: editorActor.id,
    };

    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(existing);
    tx.postDraft.create.mockResolvedValueOnce(createdDraft);
    tx.post.findUnique.mockResolvedValueOnce({ ...existing, draft: createdDraft });

    const res = await service.updateById(
      existing.id,
      { version: 4, titleVi: 'Bản sửa mới VI' },
      editorActor
    );

    expect(tx.post.updateMany).not.toHaveBeenCalled();
    expect(tx.postDraft.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        postId: existing.id,
        titleVi: 'Bản sửa mới VI',
        baseVersion: 4,
        version: 1,
      }),
    });
    expect(mockContentEvents.notify).not.toHaveBeenCalled();
    expect(res.draft?.titleVi).toBe('Bản sửa mới VI');
  });

  it('uses compare-and-set updateMany and throws 409 POST_DRAFT_VERSION_CONFLICT on concurrent draft edits', async () => {
    const existingDraft = {
      id: 'draft-1',
      postId: 'post-1',
      titleVi: 'Nháp hiện tại',
      titleEn: 'Draft EN',
      excerptVi: null,
      excerptEn: null,
      contentVi: 'Nội dung nháp dài hơn 10 ký tự.',
      contentEn: 'Draft content long enough.',
      thumbnailUrl: null,
      brandId: null,
      status: 'DRAFT',
      rejectionReason: null,
      baseVersion: 4,
      version: 2,
    };
    const existing = makePostRecord({
      id: 'post-1',
      status: 'PUBLISHED',
      version: 4,
      draft: existingDraft,
    });

    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(existing);
    tx.postDraft.updateMany.mockResolvedValueOnce({ count: 0 });

    let caught: unknown;
    try {
      await service.updateById(
        'post-1',
        { version: 4, draftVersion: 1, titleVi: 'Đụng độ nháp' },
        editorActor
      );
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(ConflictException);
    expect((caught as ConflictException).getResponse()).toMatchObject({
      statusCode: 409,
      errorCode: 'POST_DRAFT_VERSION_CONFLICT',
    });
  });

  it('uses compare-and-set updateMany and throws 409 POST_VERSION_CONFLICT on post version mismatch', async () => {
    const existing = makePostRecord({ id: 'post-1', status: 'DRAFT', version: 3 });

    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(existing);
    tx.post.updateMany.mockResolvedValueOnce({ count: 0 });

    let caught: unknown;
    try {
      await service.updateById(
        'post-1',
        { version: 2, titleVi: 'Đụng độ version bài gốc' },
        adminActor
      );
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(ConflictException);
    expect((caught as ConflictException).getResponse()).toMatchObject({
      statusCode: 409,
      errorCode: 'POST_VERSION_CONFLICT',
    });
  });

  it('writes directly to posts and keeps existing post_drafts when ADMIN edits PUBLISHED post', async () => {
    const existingDraft = {
      id: 'draft-1',
      titleVi: 'Nháp của Editor',
      version: 2,
      baseVersion: 4,
    };
    const existing = makePostRecord({
      id: 'post-1',
      status: 'PUBLISHED',
      version: 4,
      draft: existingDraft,
    });
    const updated = { ...existing, titleVi: 'Admin sửa trực tiếp', version: 5 };

    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(existing);
    tx.post.updateMany.mockResolvedValueOnce({ count: 1 });
    tx.post.findUnique.mockResolvedValueOnce(updated);

    const res = await service.updateById(
      'post-1',
      { version: 4, titleVi: 'Admin sửa trực tiếp' },
      adminActor
    );

    expect(tx.post.updateMany).toHaveBeenCalledWith({
      where: { id: 'post-1', version: 4, deletedAt: null },
      data: expect.objectContaining({
        titleVi: 'Admin sửa trực tiếp',
        version: { increment: 1 },
      }),
    });
    expect(tx.postDraft.delete).not.toHaveBeenCalled();
    expect(tx.postDraft.updateMany).not.toHaveBeenCalled();
    expect(res.draft).toEqual(existingDraft);
  });

  it('merges post_drafts atomically keeping slug on ADMIN approve; requires forceOverwriteStaleDraft when baseVersion mismatches', async () => {
    const draft = {
      id: 'draft-1',
      postId: 'post-1',
      titleVi: 'Tiêu đề nháp đã duyệt',
      titleEn: 'Approved Draft EN',
      excerptVi: 'Tóm tắt mới',
      excerptEn: 'New Excerpt',
      contentVi: 'Nội dung mới từ nháp song song.',
      contentEn: 'New content from parallel draft.',
      thumbnailUrl: null,
      brandId: null,
      status: 'PENDING_REVIEW',
      rejectionReason: null,
      baseVersion: 4,
      version: 2,
    };
    const existingStale = makePostRecord({
      id: 'post-1',
      slug: 'giu-nguyen-slug',
      status: 'PUBLISHED',
      version: 5,
      draft,
    });

    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(existingStale);

    let staleError: unknown;
    try {
      await service.reviewById('post-1', { action: 'APPROVE_DRAFT' }, adminActor);
    } catch (err) {
      staleError = err;
    }

    expect(staleError).toBeInstanceOf(ConflictException);
    expect((staleError as ConflictException).getResponse()).toMatchObject({
      errorCode: 'STALE_DRAFT_BASE_VERSION',
    });

    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(existingStale);
    tx.post.updateMany.mockResolvedValueOnce({ count: 1 });
    const mergedPost = makePostRecord({
      id: 'post-1',
      slug: 'giu-nguyen-slug',
      status: 'PUBLISHED',
      titleVi: draft.titleVi,
      version: 6,
      draft: null,
    });
    tx.post.findUnique.mockResolvedValueOnce(mergedPost);

    const approved = await service.reviewById(
      'post-1',
      { action: 'APPROVE_DRAFT', forceOverwriteStaleDraft: true },
      adminActor
    );

    expect(tx.post.updateMany).toHaveBeenCalledWith({
      where: { id: 'post-1', version: 5, deletedAt: null },
      data: expect.objectContaining({
        titleVi: draft.titleVi,
        version: { increment: 1 },
      }),
    });
    // Không bao giờ đổi slug hoặc status trong APPROVE_DRAFT
    const updateData = tx.post.updateMany.mock.calls[0][0].data;
    expect(updateData.slug).toBeUndefined();
    expect(updateData.status).toBeUndefined();
    expect(tx.postDraft.delete).toHaveBeenCalledWith({ where: { id: 'draft-1' } });
    expect(approved.slug).toBe('giu-nguyen-slug');
    expect(mockContentEvents.notify).toHaveBeenCalledWith('posts');
  });

  it('applies draft content without auto-republishing when parent post is unpublished', async () => {
    const draft = {
      id: 'draft-2',
      postId: 'post-2',
      titleVi: 'Nội dung nháp mới',
      titleEn: 'New Draft Content',
      excerptVi: null,
      excerptEn: null,
      contentVi: 'Nội dung mới dài hơn 10 ký tự.',
      contentEn: 'New content long enough.',
      thumbnailUrl: null,
      brandId: null,
      status: 'PENDING_REVIEW',
      rejectionReason: null,
      baseVersion: 3,
      version: 1,
    };
    const unpublishedParent = makePostRecord({
      id: 'post-2',
      status: 'DRAFT',
      publishedAt: null,
      version: 3,
      draft,
    });

    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(unpublishedParent);
    tx.post.updateMany.mockResolvedValueOnce({ count: 1 });
    tx.post.findUnique.mockResolvedValueOnce({
      ...unpublishedParent,
      titleVi: draft.titleVi,
      status: 'DRAFT',
      version: 4,
      draft: null,
    });

    const res = await service.reviewById('post-2', { action: 'APPROVE_DRAFT' }, adminActor);

    const updateData = tx.post.updateMany.mock.calls[0][0].data;
    expect(updateData.status).toBeUndefined();
    expect(updateData.publishedAt).toBeUndefined();
    expect(res.status).toBe('DRAFT');
  });

  it('keeps post_drafts intact on unpublish and revision restore', async () => {
    const draft = { id: 'draft-keep', titleVi: 'Nháp đang chờ' };
    const publishedWithDraft = makePostRecord({
      id: 'post-3',
      status: 'PUBLISHED',
      version: 3,
      draft,
    });

    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(publishedWithDraft);
    tx.post.updateMany.mockResolvedValueOnce({ count: 1 });
    tx.post.findUnique.mockResolvedValueOnce({
      ...publishedWithDraft,
      status: 'DRAFT',
      publishedAt: null,
      version: 4,
    });

    const unpublished = await service.unpublishById('post-3', { note: 'Tạm gỡ' }, adminActor);
    expect(tx.postDraft.delete).not.toHaveBeenCalled();
    expect(unpublished.draft).toEqual(draft);

    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(publishedWithDraft);
    (mockPrisma.postRevision.findFirst as jest.Mock).mockResolvedValueOnce({
      id: 'rev-1',
      postId: 'post-3',
      version: 1,
      snapshot: {
        titleVi: 'Bản cũ #1',
        titleEn: 'Old V1',
        contentVi: 'Nội dung cũ dài hơn 10 ký tự.',
        contentEn: 'Old content long enough.',
      },
    });
    tx.post.updateMany.mockResolvedValueOnce({ count: 1 });
    tx.post.findUnique.mockResolvedValueOnce({
      ...publishedWithDraft,
      titleVi: 'Bản cũ #1',
      version: 4,
    });

    const restored = await service.restoreRevisionById('post-3', 'rev-1', {}, adminActor);
    expect(tx.postDraft.delete).not.toHaveBeenCalled();
    expect(restored.draft).toEqual(draft);
    expect(restored.titleVi).toBe('Bản cũ #1');
  });

  it('rejects forbidden fields (authorId, status, publishedAt, updatedById, slug) with 400 Bad Request via strict Zod DTO', () => {
    for (const forbidden of [
      { authorId: adminActor.id },
      { status: 'PUBLISHED' },
      { publishedAt: new Date().toISOString() },
      { updatedById: adminActor.id },
      { slug: 'tampered-slug' },
    ]) {
      const parsed = UpdatePostRequestSchema.safeParse({
        version: 1,
        titleVi: 'Tiêu đề hợp lệ',
        ...forbidden,
      });
      expect(parsed.success).toBe(false);
    }
  });

  it('does not create post_revision when no content fields changed', async () => {
    const existing = makePostRecord({ id: 'post-1', version: 2 });
    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(existing);

    const res = await service.updateById(
      'post-1',
      { version: 2, titleVi: existing.titleVi },
      adminActor
    );

    expect(tx.postRevision.create).not.toHaveBeenCalled();
    expect(tx.post.updateMany).not.toHaveBeenCalled();
    expect(res).toEqual(existing);
  });

  it('records posts.version and includes draftVersion in snapshot when saving post_drafts', async () => {
    const existing = makePostRecord({ id: 'post-1', status: 'PUBLISHED', version: 7, draft: null });
    const createdDraft = {
      id: 'draft-7',
      postId: 'post-1',
      titleVi: 'Tiêu đề nháp mới',
      titleEn: existing.titleEn,
      excerptVi: existing.excerptVi,
      excerptEn: existing.excerptEn,
      contentVi: existing.contentVi,
      contentEn: existing.contentEn,
      thumbnailUrl: existing.thumbnailUrl,
      brandId: existing.brandId,
      status: 'DRAFT',
      rejectionReason: null,
      baseVersion: 7,
      version: 1,
    };

    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(existing);
    tx.postDraft.create.mockResolvedValueOnce(createdDraft);
    tx.post.findUnique.mockResolvedValueOnce({ ...existing, draft: createdDraft });

    await service.updateById(
      'post-1',
      { version: 7, titleVi: 'Tiêu đề nháp mới' },
      editorActor
    );

    expect(tx.postRevision.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        postId: 'post-1',
        version: 7,
        action: 'SAVE_DRAFT',
        snapshot: expect.objectContaining({
          version: 7,
          draftVersion: 1,
        }),
      }),
    });
  });

  it('soft-deletes post (ADMIN any, EDITOR own only) and excludes soft-deleted posts', async () => {
    const othersPost = makePostRecord({ id: 'post-other', authorId: otherEditorId });
    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(othersPost);
    await expect(service.removeById('post-other', editorActor)).rejects.toThrow(ForbiddenException);

    const ownPost = makePostRecord({ id: 'post-own', authorId: editorActor.id });
    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(ownPost);
    tx.post.update.mockResolvedValueOnce({ ...ownPost, deletedAt: new Date() });

    await expect(service.removeById('post-own', editorActor)).resolves.toEqual({
      message: 'Post soft-deleted successfully',
    });
    expect(tx.post.update).toHaveBeenCalledWith({
      where: { id: 'post-own' },
      data: { deletedAt: expect.any(Date), updatedById: editorActor.id },
    });

    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(othersPost);
    tx.post.update.mockResolvedValueOnce({ ...othersPost, deletedAt: new Date() });
    await expect(service.removeById('post-other', adminActor)).resolves.toEqual({
      message: 'Post soft-deleted successfully',
    });

    (mockPrisma.post.findMany as jest.Mock).mockResolvedValueOnce([]);
    await service.findAllAdmin();
    expect(mockPrisma.post.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ deletedAt: null }),
      })
    );
  });

  it('reviewById schedules future posts and rejects past schedule times', async () => {
    const existing = makePostRecord({ id: 'post-sched', status: 'PENDING_REVIEW', version: 1 });
    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(existing);

    await expect(
      service.reviewById(
        'post-sched',
        { action: 'SCHEDULE', scheduledAt: new Date(Date.now() - 60_000).toISOString() },
        adminActor
      )
    ).rejects.toThrow(BadRequestException);

    const futureIso = new Date(Date.now() + 86_400_000).toISOString();
    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(existing);
    tx.post.updateMany.mockResolvedValueOnce({ count: 1 });
    tx.post.findUnique.mockResolvedValueOnce({
      ...existing,
      status: 'PUBLISHED',
      scheduledAt: new Date(futureIso),
      version: 2,
    });

    await service.reviewById(
      'post-sched',
      { action: 'SCHEDULE', scheduledAt: futureIso },
      adminActor
    );

    expect(tx.post.updateMany).toHaveBeenCalledWith({
      where: { id: 'post-sched', version: 1, deletedAt: null },
      data: expect.objectContaining({
        status: 'PUBLISHED',
        scheduledAt: expect.any(Date),
        publishedAt: expect.any(Date),
        version: { increment: 1 },
      }),
    });
  });

  it('computes server-side isPubliclyVisible accurately on admin queries', async () => {
    const publicBrand = {
      id: 'brand-public',
      slug: 'lomora',
      nameVi: 'Lomora',
      nameEn: 'Lomora',
      status: 'PUBLISHED',
      isActive: true,
      scheduledAt: null,
      deletedAt: null,
    };
    const hiddenBrand = {
      ...publicBrand,
      id: 'brand-hidden',
      isActive: false,
    };

    const past = new Date(Date.now() - 60_000);
    const future = new Date(Date.now() + 3_600_000);

    (mockPrisma.post.findMany as jest.Mock).mockResolvedValueOnce([
      makePostRecord({
        id: 'p-live',
        status: 'PUBLISHED',
        publishedAt: past,
        scheduledAt: null,
        brandId: publicBrand.id,
        brand: publicBrand,
      }),
      makePostRecord({
        id: 'p-future',
        status: 'PUBLISHED',
        publishedAt: past,
        scheduledAt: future,
        brandId: publicBrand.id,
        brand: publicBrand,
      }),
      makePostRecord({
        id: 'p-hidden-brand',
        status: 'PUBLISHED',
        publishedAt: past,
        scheduledAt: null,
        brandId: hiddenBrand.id,
        brand: hiddenBrand,
      }),
      makePostRecord({
        id: 'p-draft',
        status: 'DRAFT',
        publishedAt: null,
        scheduledAt: null,
        brand: null,
      }),
    ]);

    const list = await service.findAllAdmin();
    expect(list.find((item) => item.id === 'p-live')?.isPubliclyVisible).toBe(true);
    expect(list.find((item) => item.id === 'p-future')?.isPubliclyVisible).toBe(false);
    expect(list.find((item) => item.id === 'p-hidden-brand')?.isPubliclyVisible).toBe(false);
    expect(list.find((item) => item.id === 'p-draft')?.isPubliclyVisible).toBe(false);

    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(
      makePostRecord({
        id: 'p-live-detail',
        status: 'PUBLISHED',
        publishedAt: past,
        scheduledAt: null,
        brand: null,
      })
    );
    const detail = await service.findByIdAdmin('p-live-detail');
    expect(detail.isPubliclyVisible).toBe(true);
  });

  it('reviewById rejects expired PENDING_REVIEW post with 409 Conflict and records AUTO_EXPIRE_TO_DRAFT revision', async () => {
    const past = new Date(Date.now() - 60_000);
    const expiredPost = makePostRecord({
      id: 'p-expired',
      status: 'PENDING_REVIEW',
      scheduledAt: past,
      reviewExpiresAt: past,
      version: 2,
    });
    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(expiredPost);
    tx.post.updateMany.mockResolvedValueOnce({ count: 1 });

    await expect(
      service.reviewById('p-expired', { action: 'PUBLISH_NOW' }, adminActor)
    ).rejects.toThrow(ConflictException);

    expect(tx.post.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'DRAFT',
          submittedAt: null,
          reviewExpiresAt: null,
        }),
      })
    );
    expect(tx.postRevision.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          postId: 'p-expired',
          actorId: null,
          action: 'AUTO_EXPIRE_TO_DRAFT',
        }),
      })
    );
  });

  it('allows EDITOR to withdraw own PENDING_REVIEW via unpublishById, forbids on PUBLISHED; toggles visibility for ADMIN only', async () => {
    const publishedPost = makePostRecord({
      id: 'p-pub',
      status: 'PUBLISHED',
      authorId: editorActor.id,
      version: 1,
    });
    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(publishedPost);
    await expect(service.unpublishById('p-pub', {}, editorActor)).rejects.toThrow(
      ForbiddenException
    );

    const ownPending = makePostRecord({
      id: 'p-pend',
      status: 'PENDING_REVIEW',
      authorId: editorActor.id,
      version: 2,
    });
    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(ownPending);
    tx.post.updateMany.mockResolvedValueOnce({ count: 1 });
    tx.post.findUnique.mockResolvedValueOnce({ ...ownPending, status: 'DRAFT', version: 3 });

    const withdrawn = await service.unpublishById('p-pend', {}, editorActor);
    expect(withdrawn.status).toBe('DRAFT');

    await expect(
      service.toggleVisibilityById('p-pub', { isActive: false }, editorActor)
    ).rejects.toThrow(ForbiddenException);

    (mockPrisma.post.findFirst as jest.Mock).mockResolvedValueOnce(publishedPost);
    tx.post.updateMany.mockResolvedValueOnce({ count: 1 });
    tx.post.findUnique.mockResolvedValueOnce({
      ...publishedPost,
      isActive: false,
      version: 2,
    });
    const hidden = await service.toggleVisibilityById('p-pub', { isActive: false }, adminActor);
    expect(hidden.isPubliclyVisible).toBe(false);
  });
});
