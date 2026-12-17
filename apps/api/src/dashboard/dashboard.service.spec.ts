import type { AuthUser } from '@hungphu/shared';
import type { PrismaService } from '../prisma/prisma.service';
import { DashboardService } from './dashboard.service';

describe('DashboardService', () => {
  const adminUser: AuthUser = {
    id: '00000000-0000-4000-8000-000000000001',
    slug: 'admin',
    email: 'admin@hungphu.vn',
    fullName: 'Admin Hung Phu',
    role: 'ADMIN',
    permissions: [],
    isActive: true,
    profileCompleted: true,
  };

  const editorUser: AuthUser = {
    id: '00000000-0000-4000-8000-000000000002',
    slug: 'editor',
    email: 'editor@hungphu.vn',
    fullName: 'Editor Hung Phu',
    role: 'EDITOR',
    permissions: [],
    isActive: true,
    profileCompleted: true,
  };

  function createMockPrisma() {
    return {
      brand: {
        count: jest.fn(),
      },
      contact: {
        count: jest.fn(),
      },
      banner: {
        count: jest.fn(),
      },
      post: {
        count: jest.fn(),
        findMany: jest.fn(),
      },
      postDraft: {
        count: jest.fn(),
        findMany: jest.fn(),
      },
      user: {
        count: jest.fn(),
      },
    };
  }

  it('returns full KPI summary and merged pending queue sorted desc for ADMIN', async () => {
    const prisma = createMockPrisma();
    prisma.brand.count
      .mockResolvedValueOnce(6)
      .mockResolvedValueOnce(4)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(1);
    prisma.contact.count
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(1);
    prisma.banner.count
      .mockResolvedValueOnce(4)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(1);
    prisma.post.count
      .mockResolvedValueOnce(3) // pendingPosts
      .mockResolvedValueOnce(8) // publishedCount
      .mockResolvedValueOnce(2); // scheduledCount
    prisma.postDraft.count.mockResolvedValueOnce(2); // pendingDrafts
    prisma.user.count
      .mockResolvedValueOnce(5) // staffTotal
      .mockResolvedValueOnce(4) // active
      .mockResolvedValueOnce(1); // pendingActivation

    prisma.post.findMany.mockResolvedValueOnce([
      {
        id: 'post-1',
        slug: 'bai-cho-duyet',
        titleVi: 'Bài chờ duyệt',
        titleEn: 'Pending Post',
        updatedAt: new Date('2026-12-16T09:00:00Z'),
        author: { fullName: 'Editor A' },
        brand: { nameVi: 'Lomora', deletedAt: null },
      },
    ]);
    prisma.postDraft.findMany.mockResolvedValueOnce([
      {
        postId: 'post-2',
        titleVi: 'Bản sửa bài đã đăng',
        titleEn: 'Draft Update',
        updatedAt: new Date('2026-12-16T10:00:00Z'),
        createdBy: { fullName: 'Editor B' },
        brand: { nameVi: 'Đã xóa', deletedAt: new Date('2026-12-10T00:00:00Z') },
        post: { slug: 'bai-da-dang' },
      },
    ]);

    const service = new DashboardService(prisma as unknown as PrismaService);
    const summary = await service.getSummary(adminUser);

    expect(summary.scope).toBe('ADMIN');
    expect(summary.ecosystems).toEqual({
      total: 6,
      publicCount: 4,
      scheduledCount: 1,
      hiddenCount: 1,
    });
    expect(summary.contacts).toEqual({
      total: 10,
      newCount: 3,
      failedCount: 1,
    });
    expect(summary.banners).toEqual({
      total: 4,
      publicCount: 2,
      scheduledCount: 1,
      expiredCount: 0,
      hiddenCount: 1,
    });
    expect(summary.pendingReview).toEqual({
      total: 5,
      pendingPosts: 3,
      pendingDrafts: 2,
    });
    expect(summary.posts).toEqual({
      publishedCount: 8,
      scheduledCount: 2,
    });
    expect(summary.staff).toEqual({
      total: 5,
      activeCount: 4,
      pendingActivationCount: 1,
    });
    expect(summary.myPosts).toBeNull();
    expect(summary.pendingItems).toHaveLength(2);
    expect(summary.pendingItems[0]).toMatchObject({
      kind: 'DRAFT',
      postId: 'post-2',
      brandNameVi: null,
    });
    expect(summary.pendingItems[1]).toMatchObject({
      kind: 'POST',
      postId: 'post-1',
      brandNameVi: 'Lomora',
    });
  });

  it('returns ecosystems, contacts and own posts while omitting pendingItems & staff for EDITOR', async () => {
    const prisma = createMockPrisma();
    prisma.brand.count
      .mockResolvedValueOnce(4)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(0);
    prisma.contact.count
      .mockResolvedValueOnce(7)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(0);
    prisma.banner.count
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(0);
    prisma.post.count
      .mockResolvedValueOnce(5) // total
      .mockResolvedValueOnce(1) // draft
      .mockResolvedValueOnce(1) // pending
      .mockResolvedValueOnce(1) // rejected
      .mockResolvedValueOnce(2); // published
    prisma.postDraft.count
      .mockResolvedValueOnce(1) // draftEdits
      .mockResolvedValueOnce(0) // pendingEdits
      .mockResolvedValueOnce(1); // rejectedEdits

    const service = new DashboardService(prisma as unknown as PrismaService);
    const summary = await service.getSummary(editorUser);

    expect(summary.scope).toBe('EDITOR');
    expect(summary.ecosystems).toEqual({
      total: 4,
      publicCount: 3,
      scheduledCount: 1,
      hiddenCount: 0,
    });
    expect(summary.contacts).toEqual({
      total: 7,
      newCount: 2,
      failedCount: 0,
    });
    expect(summary.banners).toEqual({
      total: 3,
      publicCount: 2,
      scheduledCount: 0,
      expiredCount: 1,
      hiddenCount: 0,
    });
    expect(summary.pendingReview).toBeNull();
    expect(summary.posts).toBeNull();
    expect(summary.staff).toBeNull();
    expect(summary.pendingItems).toEqual([]);
    expect(summary.myPosts).toEqual({
      total: 5,
      draftCount: 2,
      pendingCount: 1,
      rejectedCount: 2,
      publishedCount: 2,
    });
    expect(prisma.user.count).not.toHaveBeenCalled();
  });
});
