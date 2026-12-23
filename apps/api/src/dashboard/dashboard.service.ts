import { Injectable, Optional } from '@nestjs/common';
import type {
  AuthUser,
  DashboardPendingItem,
  DashboardSummaryResponse,
} from '@hungphu/shared';
import { isBannerPublic } from '../common/banner-visibility';
import { isBrandPublic } from '../common/brand-visibility';
import { ReviewExpirationService } from '../common/review-expiration.service';
import { normalizeStartOfDayVN } from '../common/workflow-policy';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly reviewExpiration?: ReviewExpirationService
  ) {}

  private async getEcosystemCounts(now: Date) {
    const [
      total,
      publicCount,
      scheduledCount,
      pendingCount,
      draftCount,
      rejectedCount,
      hiddenCount,
    ] = await Promise.all([
      this.prisma.brand.count({ where: { deletedAt: null } }),
      this.prisma.brand.count({ where: isBrandPublic(now) }),
      this.prisma.brand.count({
        where: {
          deletedAt: null,
          status: 'PUBLISHED',
          isActive: true,
          scheduledAt: { gt: now },
        },
      }),
      this.prisma.brand.count({ where: { deletedAt: null, status: 'PENDING_REVIEW' } }),
      this.prisma.brand.count({ where: { deletedAt: null, status: 'DRAFT' } }),
      this.prisma.brand.count({ where: { deletedAt: null, status: 'REJECTED' } }),
      this.prisma.brand.count({
        where: { deletedAt: null, status: 'PUBLISHED', isActive: false },
      }),
    ]);

    return {
      total,
      publicCount,
      scheduledCount,
      pendingCount,
      draftCount,
      rejectedCount,
      hiddenCount,
    };
  }

  private async getBannerCounts(now: Date) {
    const [
      total,
      publicCount,
      scheduledCount,
      pendingCount,
      draftCount,
      rejectedCount,
      expiredCount,
      hiddenCount,
    ] = await Promise.all([
      this.prisma.banner.count({ where: { deletedAt: null } }),
      this.prisma.banner.count({ where: isBannerPublic(now) }),
      this.prisma.banner.count({
        where: {
          deletedAt: null,
          status: 'PUBLISHED',
          isActive: true,
          startAt: { gt: now },
        },
      }),
      this.prisma.banner.count({ where: { deletedAt: null, status: 'PENDING_REVIEW' } }),
      this.prisma.banner.count({ where: { deletedAt: null, status: 'DRAFT' } }),
      this.prisma.banner.count({ where: { deletedAt: null, status: 'REJECTED' } }),
      this.prisma.banner.count({
        where: {
          deletedAt: null,
          status: 'PUBLISHED',
          isActive: true,
          endAt: { lte: now },
        },
      }),
      this.prisma.banner.count({
        where: { deletedAt: null, status: 'PUBLISHED', isActive: false },
      }),
    ]);

    return {
      total,
      publicCount,
      scheduledCount,
      pendingCount,
      draftCount,
      rejectedCount,
      expiredCount,
      hiddenCount,
    };
  }

  private async getJobCounts(now: Date) {
    const startOfTodayVN = normalizeStartOfDayVN(now);
    const [
      total,
      publicCount,
      scheduledCount,
      pendingCount,
      draftCount,
      rejectedCount,
      hiddenCount,
    ] = await Promise.all([
      this.prisma.jobPosting.count({ where: { deletedAt: null } }),
      this.prisma.jobPosting.count({
        where: {
          deletedAt: null,
          status: 'PUBLISHED',
          isActive: true,
          AND: [
            { OR: [{ scheduledAt: null }, { scheduledAt: { lte: now } }] },
            { OR: [{ deadline: null }, { deadline: { gte: startOfTodayVN } }] },
          ],
        },
      }),
      this.prisma.jobPosting.count({
        where: {
          deletedAt: null,
          status: 'PUBLISHED',
          isActive: true,
          scheduledAt: { gt: now },
        },
      }),
      this.prisma.jobPosting.count({
        where: { deletedAt: null, status: 'PENDING_REVIEW' },
      }),
      this.prisma.jobPosting.count({ where: { deletedAt: null, status: 'DRAFT' } }),
      this.prisma.jobPosting.count({ where: { deletedAt: null, status: 'REJECTED' } }),
      this.prisma.jobPosting.count({
        where: { deletedAt: null, status: 'PUBLISHED', isActive: false },
      }),
    ]);

    return {
      total,
      publicCount,
      scheduledCount,
      pendingCount,
      draftCount,
      rejectedCount,
      hiddenCount,
    };
  }

  private async getContactCounts() {
    const [total, newCount, failedCount] = await Promise.all([
      this.prisma.contact.count(),
      this.prisma.contact.count({ where: { status: 'NEW' } }),
      this.prisma.contact.count({ where: { status: 'EMAIL_FAILED' } }),
    ]);

    return {
      total,
      newCount,
      failedCount,
    };
  }

  private async getAboutSummary() {
    const row = await this.prisma.aboutPage.findUnique({
      where: { id: 'default' },
      select: {
        id: true,
        pendingDraft: true,
        draftStatus: true,
        draftScheduledAt: true,
        draftReviewExpiresAt: true,
        draftApprovedToApplyAt: true,
        updatedAt: true,
        draftUpdatedBy: { select: { fullName: true } },
      },
    });
    return row;
  }

  async getSummary(actor: AuthUser): Promise<DashboardSummaryResponse> {
    const now = new Date();
    await this.reviewExpiration?.runSweep(now);

    const [ecosystems, contacts, banners, jobs, aboutRow] = await Promise.all([
      this.getEcosystemCounts(now),
      this.getContactCounts(),
      this.getBannerCounts(now),
      this.getJobCounts(now),
      this.getAboutSummary(),
    ]);

    const aboutSummary = {
      hasPendingDraft: Boolean(aboutRow?.pendingDraft),
      draftStatus: aboutRow?.draftStatus ?? null,
      draftScheduledAt: aboutRow?.draftScheduledAt
        ? aboutRow.draftScheduledAt.toISOString()
        : null,
      draftApprovedToApplyAt: aboutRow?.draftApprovedToApplyAt
        ? aboutRow.draftApprovedToApplyAt.toISOString()
        : null,
    };

    if (actor.role === 'ADMIN') {
      const [
        pendingPostsCount,
        pendingDraftsCount,
        publishedCount,
        scheduledCount,
        hiddenPostsCount,
        staffTotal,
        staffActiveCount,
        staffPendingActivationCount,
        pendingPosts,
        pendingDrafts,
        pendingBrands,
        pendingBanners,
        pendingJobs,
      ] = await Promise.all([
        this.prisma.post.count({
          where: { deletedAt: null, status: 'PENDING_REVIEW' },
        }),
        this.prisma.postDraft.count({
          where: { status: 'PENDING_REVIEW', post: { deletedAt: null } },
        }),
        this.prisma.post.count({
          where: {
            deletedAt: null,
            status: 'PUBLISHED',
            isActive: true,
            AND: [
              { OR: [{ publishedAt: null }, { publishedAt: { lte: now } }] },
              { OR: [{ scheduledAt: null }, { scheduledAt: { lte: now } }] },
            ],
          },
        }),
        this.prisma.post.count({
          where: {
            deletedAt: null,
            status: 'PUBLISHED',
            isActive: true,
            scheduledAt: { gt: now },
          },
        }),
        this.prisma.post.count({
          where: { deletedAt: null, status: 'PUBLISHED', isActive: false },
        }),
        this.prisma.user.count(),
        this.prisma.user.count({
          where: { passwordHash: { not: null }, isActive: true },
        }),
        this.prisma.user.count({ where: { passwordHash: null } }),
        this.prisma.post.findMany({
          where: { deletedAt: null, status: 'PENDING_REVIEW' },
          orderBy: { updatedAt: 'desc' },
          take: 10,
          select: {
            id: true,
            slug: true,
            titleVi: true,
            titleEn: true,
            scheduledAt: true,
            reviewExpiresAt: true,
            updatedAt: true,
            author: { select: { fullName: true } },
            brand: { select: { nameVi: true, deletedAt: true } },
          },
        }),
        this.prisma.postDraft.findMany({
          where: { status: 'PENDING_REVIEW', post: { deletedAt: null } },
          orderBy: { updatedAt: 'desc' },
          take: 10,
          select: {
            postId: true,
            titleVi: true,
            titleEn: true,
            scheduledAt: true,
            reviewExpiresAt: true,
            updatedAt: true,
            createdBy: { select: { fullName: true } },
            brand: { select: { nameVi: true, deletedAt: true } },
            post: { select: { slug: true } },
          },
        }),
        this.prisma.brand.findMany({
          where: { deletedAt: null, status: 'PENDING_REVIEW' },
          orderBy: { updatedAt: 'desc' },
          take: 10,
          select: {
            id: true,
            slug: true,
            nameVi: true,
            nameEn: true,
            scheduledAt: true,
            reviewExpiresAt: true,
            updatedAt: true,
            createdBy: { select: { fullName: true } },
          },
        }),
        this.prisma.banner.findMany({
          where: { deletedAt: null, status: 'PENDING_REVIEW' },
          orderBy: { updatedAt: 'desc' },
          take: 10,
          select: {
            id: true,
            titleVi: true,
            titleEn: true,
            startAt: true,
            reviewExpiresAt: true,
            updatedAt: true,
            createdBy: { select: { fullName: true } },
          },
        }),
        this.prisma.jobPosting.findMany({
          where: { deletedAt: null, status: 'PENDING_REVIEW' },
          orderBy: { updatedAt: 'desc' },
          take: 10,
          select: {
            id: true,
            slug: true,
            titleVi: true,
            titleEn: true,
            scheduledAt: true,
            reviewExpiresAt: true,
            updatedAt: true,
            createdBy: { select: { fullName: true } },
          },
        }),
      ]);

      const mappedPosts: DashboardPendingItem[] = pendingPosts.map((post) => ({
        kind: 'POST',
        entityId: post.id,
        postId: post.id,
        slug: post.slug,
        titleVi: post.titleVi,
        titleEn: post.titleEn,
        authorName: post.author?.fullName ?? null,
        brandNameVi: post.brand && !post.brand.deletedAt ? post.brand.nameVi : null,
        scheduledAt: post.scheduledAt ? post.scheduledAt.toISOString() : null,
        reviewExpiresAt: post.reviewExpiresAt ? post.reviewExpiresAt.toISOString() : null,
        updatedAt: post.updatedAt.toISOString(),
      }));

      const mappedDrafts: DashboardPendingItem[] = pendingDrafts.map((draft) => ({
        kind: 'DRAFT',
        entityId: draft.postId,
        postId: draft.postId,
        slug: draft.post.slug,
        titleVi: draft.titleVi,
        titleEn: draft.titleEn,
        authorName: draft.createdBy?.fullName ?? null,
        brandNameVi: draft.brand && !draft.brand.deletedAt ? draft.brand.nameVi : null,
        scheduledAt: draft.scheduledAt ? draft.scheduledAt.toISOString() : null,
        reviewExpiresAt: draft.reviewExpiresAt ? draft.reviewExpiresAt.toISOString() : null,
        updatedAt: draft.updatedAt.toISOString(),
      }));

      const mappedBrands: DashboardPendingItem[] = pendingBrands.map((brand) => ({
        kind: 'BRAND',
        entityId: brand.id,
        postId: brand.id,
        slug: brand.slug,
        titleVi: brand.nameVi,
        titleEn: brand.nameEn,
        authorName: brand.createdBy?.fullName ?? null,
        brandNameVi: brand.nameVi,
        scheduledAt: brand.scheduledAt ? brand.scheduledAt.toISOString() : null,
        reviewExpiresAt: brand.reviewExpiresAt ? brand.reviewExpiresAt.toISOString() : null,
        updatedAt: brand.updatedAt.toISOString(),
      }));

      const mappedBanners: DashboardPendingItem[] = pendingBanners.map((banner) => ({
        kind: 'BANNER',
        entityId: banner.id,
        postId: banner.id,
        slug: banner.id,
        titleVi: banner.titleVi,
        titleEn: banner.titleEn,
        authorName: banner.createdBy?.fullName ?? null,
        brandNameVi: null,
        scheduledAt: banner.startAt ? banner.startAt.toISOString() : null,
        reviewExpiresAt: banner.reviewExpiresAt ? banner.reviewExpiresAt.toISOString() : null,
        updatedAt: banner.updatedAt.toISOString(),
      }));

      const mappedJobs: DashboardPendingItem[] = pendingJobs.map((job) => ({
        kind: 'JOB',
        entityId: job.id,
        postId: job.id,
        slug: job.slug,
        titleVi: job.titleVi,
        titleEn: job.titleEn,
        authorName: job.createdBy?.fullName ?? null,
        brandNameVi: null,
        scheduledAt: job.scheduledAt ? job.scheduledAt.toISOString() : null,
        reviewExpiresAt: job.reviewExpiresAt ? job.reviewExpiresAt.toISOString() : null,
        updatedAt: job.updatedAt.toISOString(),
      }));

      const pendingAboutDraft =
        aboutRow?.pendingDraft && aboutRow.draftStatus === 'PENDING_REVIEW' ? 1 : 0;

      const mappedAbout: DashboardPendingItem[] =
        pendingAboutDraft === 1 && aboutRow
          ? [
              {
                kind: 'ABOUT_DRAFT',
                entityId: aboutRow.id,
                postId: aboutRow.id,
                slug: 'gioi-thieu',
                titleVi: 'Bản cập nhật Trang Giới thiệu',
                titleEn: 'About Page Draft Update',
                authorName: aboutRow.draftUpdatedBy?.fullName ?? null,
                brandNameVi: null,
                scheduledAt: aboutRow.draftScheduledAt
                  ? aboutRow.draftScheduledAt.toISOString()
                  : null,
                reviewExpiresAt: aboutRow.draftReviewExpiresAt
                  ? aboutRow.draftReviewExpiresAt.toISOString()
                  : null,
                updatedAt: aboutRow.updatedAt.toISOString(),
              },
            ]
          : [];

      const pendingItems = [
        ...mappedPosts,
        ...mappedDrafts,
        ...mappedBrands,
        ...mappedBanners,
        ...mappedJobs,
        ...mappedAbout,
      ]
        .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
        .slice(0, 15);

      return {
        scope: 'ADMIN',
        ecosystems,
        contacts,
        banners,
        jobs,
        about: aboutSummary,
        pendingReview: {
          total:
            pendingPostsCount +
            pendingDraftsCount +
            ecosystems.pendingCount +
            banners.pendingCount +
            jobs.pendingCount +
            pendingAboutDraft,
          pendingPosts: pendingPostsCount,
          pendingDrafts: pendingDraftsCount,
          pendingBrands: ecosystems.pendingCount,
          pendingBanners: banners.pendingCount,
          pendingJobs: jobs.pendingCount,
          pendingAboutDraft,
        },
        posts: {
          publishedCount,
          scheduledCount,
          hiddenCount: hiddenPostsCount,
        },
        staff: {
          total: staffTotal,
          activeCount: staffActiveCount,
          pendingActivationCount: staffPendingActivationCount,
        },
        myPosts: null,
        pendingItems,
      };
    }

    const [
      total,
      draftPosts,
      pendingPosts,
      rejectedPosts,
      publishedCount,
      draftEdits,
      pendingEdits,
      rejectedEdits,
      autoReturnedPosts,
      autoReturnedDrafts,
      autoReturnedBrands,
      autoReturnedBanners,
      autoReturnedJobs,
      autoReturnedAbout,
    ] = await Promise.all([
      this.prisma.post.count({ where: { authorId: actor.id, deletedAt: null } }),
      this.prisma.post.count({
        where: { authorId: actor.id, deletedAt: null, status: 'DRAFT' },
      }),
      this.prisma.post.count({
        where: { authorId: actor.id, deletedAt: null, status: 'PENDING_REVIEW' },
      }),
      this.prisma.post.count({
        where: { authorId: actor.id, deletedAt: null, status: 'REJECTED' },
      }),
      this.prisma.post.count({
        where: { authorId: actor.id, deletedAt: null, status: 'PUBLISHED' },
      }),
      this.prisma.postDraft.count({
        where: { createdById: actor.id, status: 'DRAFT', post: { deletedAt: null } },
      }),
      this.prisma.postDraft.count({
        where: {
          createdById: actor.id,
          status: 'PENDING_REVIEW',
          post: { deletedAt: null },
        },
      }),
      this.prisma.postDraft.count({
        where: { createdById: actor.id, status: 'REJECTED', post: { deletedAt: null } },
      }),
      this.prisma.post.count({
        where: {
          authorId: actor.id,
          deletedAt: null,
          status: 'DRAFT',
          autoReturnedReason: { not: null },
        },
      }),
      this.prisma.postDraft.count({
        where: {
          createdById: actor.id,
          status: 'DRAFT',
          autoReturnedReason: { not: null },
          post: { deletedAt: null },
        },
      }),
      this.prisma.brand.count({
        where: {
          createdById: actor.id,
          deletedAt: null,
          status: 'DRAFT',
          autoReturnedReason: { not: null },
        },
      }),
      this.prisma.banner.count({
        where: {
          createdById: actor.id,
          deletedAt: null,
          status: 'DRAFT',
          autoReturnedReason: { not: null },
        },
      }),
      this.prisma.jobPosting.count({
        where: {
          createdById: actor.id,
          deletedAt: null,
          status: 'DRAFT',
          autoReturnedReason: { not: null },
        },
      }),
      this.prisma.aboutPage.count({
        where: {
          id: 'default',
          draftUpdatedById: actor.id,
          draftStatus: 'DRAFT',
          draftAutoReturnedReason: { not: null },
        },
      }),
    ]);

    return {
      scope: 'EDITOR',
      ecosystems,
      contacts,
      banners,
      jobs,
      about: aboutSummary,
      pendingReview: null,
      posts: null,
      staff: null,
      myPosts: {
        total,
        draftCount: draftPosts + draftEdits,
        pendingCount: pendingPosts + pendingEdits,
        rejectedCount: rejectedPosts + rejectedEdits,
        publishedCount,
        autoReturnedCount:
          autoReturnedPosts +
          autoReturnedDrafts +
          autoReturnedBrands +
          autoReturnedBanners +
          autoReturnedJobs +
          autoReturnedAbout,
      },
      pendingItems: [],
    };
  }
}
