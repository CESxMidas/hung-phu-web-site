import { Injectable } from '@nestjs/common';
import type {
  AuthUser,
  DashboardPendingItem,
  DashboardSummaryResponse,
} from '@hungphu/shared';
import { isBannerPublic } from '../common/banner-visibility';
import { isBrandPublic } from '../common/brand-visibility';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  private async getEcosystemCounts(now: Date) {
    const [total, publicCount, scheduledCount, hiddenCount] = await Promise.all([
      this.prisma.brand.count({
        where: { deletedAt: null },
      }),
      this.prisma.brand.count({
        where: isBrandPublic(now),
      }),
      this.prisma.brand.count({
        where: {
          deletedAt: null,
          isActive: true,
          scheduledAt: { gt: now },
        },
      }),
      this.prisma.brand.count({
        where: {
          deletedAt: null,
          isActive: false,
        },
      }),
    ]);

    return {
      total,
      publicCount,
      scheduledCount,
      hiddenCount,
    };
  }

  private async getBannerCounts(now: Date) {
    const [total, publicCount, scheduledCount, expiredCount, hiddenCount] = await Promise.all([
      this.prisma.banner.count({
        where: { deletedAt: null },
      }),
      this.prisma.banner.count({
        where: isBannerPublic(now),
      }),
      this.prisma.banner.count({
        where: {
          deletedAt: null,
          isActive: true,
          startAt: { gt: now },
        },
      }),
      this.prisma.banner.count({
        where: {
          deletedAt: null,
          isActive: true,
          endAt: { lte: now },
        },
      }),
      this.prisma.banner.count({
        where: {
          deletedAt: null,
          isActive: false,
        },
      }),
    ]);

    return {
      total,
      publicCount,
      scheduledCount,
      expiredCount,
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

  async getSummary(actor: AuthUser): Promise<DashboardSummaryResponse> {
    const now = new Date();

    if (actor.role === 'ADMIN') {
      const [
        ecosystems,
        contacts,
        banners,
        pendingPostsCount,
        pendingDraftsCount,
        publishedCount,
        scheduledCount,
        staffTotal,
        staffActiveCount,
        staffPendingActivationCount,
        pendingPosts,
        pendingDrafts,
      ] = await Promise.all([
        this.getEcosystemCounts(now),
        this.getContactCounts(),
        this.getBannerCounts(now),
        this.prisma.post.count({
          where: {
            deletedAt: null,
            status: 'PENDING_REVIEW',
          },
        }),
        this.prisma.postDraft.count({
          where: {
            status: 'PENDING_REVIEW',
            post: { deletedAt: null },
          },
        }),
        this.prisma.post.count({
          where: {
            deletedAt: null,
            status: 'PUBLISHED',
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
            scheduledAt: { gt: now },
          },
        }),
        this.prisma.user.count(),
        this.prisma.user.count({
          where: {
            passwordHash: { not: null },
            isActive: true,
          },
        }),
        this.prisma.user.count({
          where: {
            passwordHash: null,
          },
        }),
        this.prisma.post.findMany({
          where: {
            deletedAt: null,
            status: 'PENDING_REVIEW',
          },
          orderBy: { updatedAt: 'desc' },
          take: 10,
          select: {
            id: true,
            slug: true,
            titleVi: true,
            titleEn: true,
            updatedAt: true,
            author: { select: { fullName: true } },
            brand: { select: { nameVi: true, deletedAt: true } },
          },
        }),
        this.prisma.postDraft.findMany({
          where: {
            status: 'PENDING_REVIEW',
            post: { deletedAt: null },
          },
          orderBy: { updatedAt: 'desc' },
          take: 10,
          select: {
            postId: true,
            titleVi: true,
            titleEn: true,
            updatedAt: true,
            createdBy: { select: { fullName: true } },
            brand: { select: { nameVi: true, deletedAt: true } },
            post: { select: { slug: true } },
          },
        }),
      ]);

      const mappedPosts: DashboardPendingItem[] = pendingPosts.map((post) => ({
        kind: 'POST',
        postId: post.id,
        slug: post.slug,
        titleVi: post.titleVi,
        titleEn: post.titleEn,
        authorName: post.author?.fullName ?? null,
        brandNameVi: post.brand && !post.brand.deletedAt ? post.brand.nameVi : null,
        updatedAt: post.updatedAt.toISOString(),
      }));

      const mappedDrafts: DashboardPendingItem[] = pendingDrafts.map((draft) => ({
        kind: 'DRAFT',
        postId: draft.postId,
        slug: draft.post.slug,
        titleVi: draft.titleVi,
        titleEn: draft.titleEn,
        authorName: draft.createdBy?.fullName ?? null,
        brandNameVi: draft.brand && !draft.brand.deletedAt ? draft.brand.nameVi : null,
        updatedAt: draft.updatedAt.toISOString(),
      }));

      const pendingItems = [...mappedPosts, ...mappedDrafts]
        .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
        .slice(0, 10);

      return {
        scope: 'ADMIN',
        ecosystems,
        contacts,
        banners,
        pendingReview: {
          total: pendingPostsCount + pendingDraftsCount,
          pendingPosts: pendingPostsCount,
          pendingDrafts: pendingDraftsCount,
        },
        posts: {
          publishedCount,
          scheduledCount,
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

    const [ecosystems, contacts, banners, myPosts] = await Promise.all([
      this.getEcosystemCounts(now),
      this.getContactCounts(),
      this.getBannerCounts(now),
      Promise.all([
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
      ]).then(
        ([
          total,
          draftPosts,
          pendingPosts,
          rejectedPosts,
          publishedCount,
          draftEdits,
          pendingEdits,
          rejectedEdits,
        ]) => ({
          total,
          draftCount: draftPosts + draftEdits,
          pendingCount: pendingPosts + pendingEdits,
          rejectedCount: rejectedPosts + rejectedEdits,
          publishedCount,
        })
      ),
    ]);

    return {
      scope: 'EDITOR',
      ecosystems,
      contacts,
      banners,
      pendingReview: null,
      posts: null,
      staff: null,
      myPosts,
      pendingItems: [],
    };
  }
}
