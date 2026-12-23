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
        count: jest.fn().mockResolvedValue(0),
        findMany: jest.fn().mockResolvedValue([]),
      },
      contact: {
        count: jest.fn().mockResolvedValue(0),
      },
      banner: {
        count: jest.fn().mockResolvedValue(0),
        findMany: jest.fn().mockResolvedValue([]),
      },
      jobPosting: {
        count: jest.fn().mockResolvedValue(0),
        findMany: jest.fn().mockResolvedValue([]),
      },
      aboutPage: {
        findUnique: jest.fn().mockResolvedValue(null),
        count: jest.fn().mockResolvedValue(0),
      },
      post: {
        count: jest.fn().mockResolvedValue(0),
        findMany: jest.fn().mockResolvedValue([]),
      },
      postDraft: {
        count: jest.fn().mockResolvedValue(0),
        findMany: jest.fn().mockResolvedValue([]),
      },
      user: {
        count: jest.fn().mockResolvedValue(0),
      },
    };
  }

  it('returns full KPI summary and merged pending queue across all modules sorted desc for ADMIN', async () => {
    const prisma = createMockPrisma();
    prisma.brand.count
      .mockResolvedValueOnce(6) // total
      .mockResolvedValueOnce(3) // public
      .mockResolvedValueOnce(1) // scheduled
      .mockResolvedValueOnce(1) // pending
      .mockResolvedValueOnce(0) // draft
      .mockResolvedValueOnce(0) // rejected
      .mockResolvedValueOnce(1); // hidden
    prisma.contact.count
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(1);
    prisma.banner.count
      .mockResolvedValueOnce(5) // total
      .mockResolvedValueOnce(2) // public
      .mockResolvedValueOnce(1) // scheduled
      .mockResolvedValueOnce(1) // pending
      .mockResolvedValueOnce(0) // draft
      .mockResolvedValueOnce(0) // rejected
      .mockResolvedValueOnce(0) // expired
      .mockResolvedValueOnce(1); // hidden
    prisma.jobPosting.count
      .mockResolvedValueOnce(4) // total
      .mockResolvedValueOnce(2) // public
      .mockResolvedValueOnce(0) // scheduled
      .mockResolvedValueOnce(1) // pending
      .mockResolvedValueOnce(1) // draft
      .mockResolvedValueOnce(0) // rejected
      .mockResolvedValueOnce(0); // hidden
    prisma.aboutPage.findUnique.mockResolvedValueOnce({
      id: 'default',
      pendingDraft: { heroTitleVi: 'Draft' },
      draftStatus: 'PENDING_REVIEW',
      draftScheduledAt: null,
      draftReviewExpiresAt: new Date('2026-12-26T10:00:00Z'),
      draftApprovedToApplyAt: null,
      updatedAt: new Date('2026-12-16T12:00:00Z'),
      draftUpdatedBy: { fullName: 'Editor About' },
    });
    prisma.post.count
      .mockResolvedValueOnce(3) // pendingPosts
      .mockResolvedValueOnce(8) // publishedCount
      .mockResolvedValueOnce(2) // scheduledCount
      .mockResolvedValueOnce(1); // hiddenPostsCount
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
        scheduledAt: null,
        reviewExpiresAt: null,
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
        scheduledAt: null,
        reviewExpiresAt: null,
        updatedAt: new Date('2026-12-16T10:00:00Z'),
        createdBy: { fullName: 'Editor B' },
        brand: { nameVi: 'Đã xóa', deletedAt: new Date('2026-12-10T00:00:00Z') },
        post: { slug: 'bai-da-dang' },
      },
    ]);
    prisma.brand.findMany.mockResolvedValueOnce([
      {
        id: 'brand-1',
        slug: 'eco-moi',
        nameVi: 'Eco Mới',
        nameEn: 'New Eco',
        scheduledAt: null,
        reviewExpiresAt: null,
        updatedAt: new Date('2026-12-16T11:00:00Z'),
        createdBy: { fullName: 'Editor C' },
      },
    ]);

    const service = new DashboardService(prisma as unknown as PrismaService);
    const summary = await service.getSummary(adminUser);

    expect(summary.scope).toBe('ADMIN');
    expect(summary.ecosystems).toEqual({
      total: 6,
      publicCount: 3,
      scheduledCount: 1,
      pendingCount: 1,
      draftCount: 0,
      rejectedCount: 0,
      hiddenCount: 1,
    });
    expect(summary.pendingReview).toEqual({
      total: 9,
      pendingPosts: 3,
      pendingDrafts: 2,
      pendingBrands: 1,
      pendingBanners: 1,
      pendingJobs: 1,
      pendingAboutDraft: 1,
    });
    expect(summary.posts).toEqual({
      publishedCount: 8,
      scheduledCount: 2,
      hiddenCount: 1,
    });
    expect(summary.pendingItems).toHaveLength(4);
    expect(summary.pendingItems[0]).toMatchObject({ kind: 'ABOUT_DRAFT', entityId: 'default' });
    expect(summary.pendingItems[1]).toMatchObject({ kind: 'BRAND', entityId: 'brand-1' });
    expect(summary.pendingItems[2]).toMatchObject({ kind: 'DRAFT', postId: 'post-2', brandNameVi: null });
    expect(summary.pendingItems[3]).toMatchObject({ kind: 'POST', postId: 'post-1', brandNameVi: 'Lomora' });
  });

  it('returns counts and own posts/autoReturnedCount while omitting pendingItems & staff for EDITOR', async () => {
    const prisma = createMockPrisma();
    prisma.brand.count
      .mockResolvedValueOnce(4)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(0);
    prisma.contact.count
      .mockResolvedValueOnce(7)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(0);
    prisma.banner.count
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(0);
    prisma.jobPosting.count
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(0);
    prisma.post.count
      .mockResolvedValueOnce(5) // total
      .mockResolvedValueOnce(1) // draft
      .mockResolvedValueOnce(1) // pending
      .mockResolvedValueOnce(1) // rejected
      .mockResolvedValueOnce(2) // published
      .mockResolvedValueOnce(1); // autoReturnedPosts
    prisma.postDraft.count
      .mockResolvedValueOnce(1) // draftEdits
      .mockResolvedValueOnce(0) // pendingEdits
      .mockResolvedValueOnce(1) // rejectedEdits
      .mockResolvedValueOnce(0); // autoReturnedDrafts

    const service = new DashboardService(prisma as unknown as PrismaService);
    const summary = await service.getSummary(editorUser);

    expect(summary.scope).toBe('EDITOR');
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
      autoReturnedCount: 1,
    });
    expect(prisma.user.count).not.toHaveBeenCalled();
  });
});
