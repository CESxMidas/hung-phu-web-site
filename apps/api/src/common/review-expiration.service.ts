import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { AboutPageContentSchema } from '@hungphu/shared';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ContentEventsService } from './content-events.service';
import {
  buildAutoReturnedReason,
  getReviewTimeoutHours,
} from './workflow-policy';

const SWEEP_INTERVAL_MS = 60_000;

@Injectable()
export class ReviewExpirationService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ReviewExpirationService.name);
  private timer: NodeJS.Timeout | null = null;
  private isSweeping = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly contentEvents: ContentEventsService
  ) {}

  onModuleInit(): void {
    if (process.env.NODE_ENV === 'test') {
      return;
    }
    void this.runSweep().catch((error: unknown) => {
      this.logger.warn(
        `Initial workflow sweep failed: ${error instanceof Error ? error.message : String(error)}`
      );
    });
    this.timer = setInterval(() => {
      void this.runSweep().catch((error: unknown) => {
        this.logger.warn(
          `Scheduled workflow sweep failed: ${error instanceof Error ? error.message : String(error)}`
        );
      });
    }, SWEEP_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async runSweep(now: Date = new Date()): Promise<void> {
    if (this.isSweeping) {
      return;
    }
    this.isSweeping = true;
    try {
      await this.expireOverdueReviews(now);
      await this.applyApprovedAboutDrafts(now);
    } finally {
      this.isSweeping = false;
    }
  }

  /**
   * Quét toàn bộ hồ sơ PENDING_REVIEW đã quá hạn chờ duyệt (reviewExpiresAt <= now)
   * hoặc quá giờ đề xuất xuất bản (scheduledAt / startAt <= now) để tự động trả về DRAFT.
   */
  async expireOverdueReviews(now: Date = new Date()): Promise<{
    posts: number;
    postDrafts: number;
    brands: number;
    banners: number;
    jobs: number;
    aboutDrafts: number;
  }> {
    const timeoutHours = getReviewTimeoutHours();

    const expiredPosts = await this.prisma.post.findMany({
      where: {
        deletedAt: null,
        status: 'PENDING_REVIEW',
        OR: [
          { reviewExpiresAt: { lte: now } },
          { scheduledAt: { not: null, lte: now } },
        ],
      },
      select: {
        id: true,
        slug: true,
        titleVi: true,
        titleEn: true,
        excerptVi: true,
        excerptEn: true,
        contentVi: true,
        contentEn: true,
        thumbnailUrl: true,
        brandId: true,
        status: true,
        rejectionReason: true,
        publishedAt: true,
        scheduledAt: true,
        reviewExpiresAt: true,
        version: true,
      },
    });

    let postsCount = 0;
    if (expiredPosts.length > 0) {
      await this.prisma.$transaction(async (tx) => {
        for (const post of expiredPosts) {
          const reason = buildAutoReturnedReason(
            post.reviewExpiresAt,
            post.scheduledAt,
            now,
            timeoutHours
          );
          const cas = await tx.post.updateMany({
            where: {
              id: post.id,
              status: 'PENDING_REVIEW',
              version: post.version,
              deletedAt: null,
            },
            data: {
              status: 'DRAFT',
              submittedAt: null,
              reviewExpiresAt: null,
              rejectionReason: null,
              autoReturnedReason: reason,
              version: { increment: 1 },
            },
          });
          if (cas.count > 0) {
            postsCount += 1;
            const nextVersion = post.version + 1;
            await tx.postRevision.create({
              data: {
                postId: post.id,
                version: nextVersion,
                actorId: null,
                action: 'AUTO_EXPIRE_TO_DRAFT',
                changedFields: ['status'],
                note: reason,
                snapshot: {
                  slug: post.slug,
                  titleVi: post.titleVi,
                  titleEn: post.titleEn,
                  excerptVi: post.excerptVi,
                  excerptEn: post.excerptEn,
                  contentVi: post.contentVi,
                  contentEn: post.contentEn,
                  thumbnailUrl: post.thumbnailUrl,
                  brandId: post.brandId,
                  status: 'DRAFT',
                  rejectionReason: null,
                  publishedAt: post.publishedAt
                    ? post.publishedAt.toISOString()
                    : null,
                  scheduledAt: post.scheduledAt
                    ? post.scheduledAt.toISOString()
                    : null,
                  version: nextVersion,
                },
              },
            });
          }
        }
      });
    }

    const expiredDrafts = await this.prisma.postDraft.findMany({
      where: {
        status: 'PENDING_REVIEW',
        OR: [
          { reviewExpiresAt: { lte: now } },
          { scheduledAt: { not: null, lte: now } },
        ],
      },
      include: {
        post: {
          select: {
            id: true,
            slug: true,
            version: true,
          },
        },
      },
    });

    let postDraftsCount = 0;
    if (expiredDrafts.length > 0) {
      await this.prisma.$transaction(async (tx) => {
        for (const draft of expiredDrafts) {
          const reason = buildAutoReturnedReason(
            draft.reviewExpiresAt,
            draft.scheduledAt,
            now,
            timeoutHours
          );
          const cas = await tx.postDraft.updateMany({
            where: {
              id: draft.id,
              status: 'PENDING_REVIEW',
              version: draft.version,
            },
            data: {
              status: 'DRAFT',
              submittedAt: null,
              reviewExpiresAt: null,
              rejectionReason: null,
              autoReturnedReason: reason,
              version: { increment: 1 },
            },
          });
          if (cas.count > 0) {
            postDraftsCount += 1;
            await tx.postRevision.create({
              data: {
                postId: draft.postId,
                version: draft.post.version,
                actorId: null,
                action: 'AUTO_EXPIRE_TO_DRAFT',
                changedFields: ['draft.status'],
                note: reason,
                snapshot: {
                  slug: draft.post.slug,
                  titleVi: draft.titleVi,
                  titleEn: draft.titleEn,
                  excerptVi: draft.excerptVi,
                  excerptEn: draft.excerptEn,
                  contentVi: draft.contentVi,
                  contentEn: draft.contentEn,
                  thumbnailUrl: draft.thumbnailUrl,
                  brandId: draft.brandId,
                  status: 'DRAFT',
                  rejectionReason: null,
                  publishedAt: null,
                  scheduledAt: draft.scheduledAt
                    ? draft.scheduledAt.toISOString()
                    : null,
                  version: draft.post.version,
                },
              },
            });
          }
        }
      });
    }

    const timeoutReason = `Đã quá hạn chờ duyệt (${timeoutHours} giờ) nên hệ thống tự động trả về Nháp.`;
    const scheduleExpiredReason =
      'Đã quá thời điểm đề xuất xuất bản nhưng chưa được duyệt nên hệ thống tự động trả về Nháp.';

    const brandScheduleExpired = await this.prisma.brand.updateMany({
      where: {
        deletedAt: null,
        status: 'PENDING_REVIEW',
        scheduledAt: { not: null, lte: now },
      },
      data: {
        status: 'DRAFT',
        submittedAt: null,
        reviewExpiresAt: null,
        rejectionReason: null,
        autoReturnedReason: scheduleExpiredReason,
      },
    });
    const brandTimeoutExpired = await this.prisma.brand.updateMany({
      where: {
        deletedAt: null,
        status: 'PENDING_REVIEW',
        reviewExpiresAt: { lte: now },
      },
      data: {
        status: 'DRAFT',
        submittedAt: null,
        reviewExpiresAt: null,
        rejectionReason: null,
        autoReturnedReason: timeoutReason,
      },
    });
    const brandsCount = brandScheduleExpired.count + brandTimeoutExpired.count;

    const bannerScheduleExpired = await this.prisma.banner.updateMany({
      where: {
        deletedAt: null,
        status: 'PENDING_REVIEW',
        startAt: { not: null, lte: now },
      },
      data: {
        status: 'DRAFT',
        submittedAt: null,
        reviewExpiresAt: null,
        rejectionReason: null,
        autoReturnedReason: scheduleExpiredReason,
      },
    });
    const bannerTimeoutExpired = await this.prisma.banner.updateMany({
      where: {
        deletedAt: null,
        status: 'PENDING_REVIEW',
        reviewExpiresAt: { lte: now },
      },
      data: {
        status: 'DRAFT',
        submittedAt: null,
        reviewExpiresAt: null,
        rejectionReason: null,
        autoReturnedReason: timeoutReason,
      },
    });
    const bannersCount = bannerScheduleExpired.count + bannerTimeoutExpired.count;

    const jobScheduleExpired = await this.prisma.jobPosting.updateMany({
      where: {
        deletedAt: null,
        status: 'PENDING_REVIEW',
        scheduledAt: { not: null, lte: now },
      },
      data: {
        status: 'DRAFT',
        submittedAt: null,
        reviewExpiresAt: null,
        rejectionReason: null,
        autoReturnedReason: scheduleExpiredReason,
      },
    });
    const jobTimeoutExpired = await this.prisma.jobPosting.updateMany({
      where: {
        deletedAt: null,
        status: 'PENDING_REVIEW',
        reviewExpiresAt: { lte: now },
      },
      data: {
        status: 'DRAFT',
        submittedAt: null,
        reviewExpiresAt: null,
        rejectionReason: null,
        autoReturnedReason: timeoutReason,
      },
    });
    const jobsCount = jobScheduleExpired.count + jobTimeoutExpired.count;

    const aboutScheduleExpired = await this.prisma.aboutPage.updateMany({
      where: {
        id: 'default',
        draftStatus: 'PENDING_REVIEW',
        draftScheduledAt: { not: null, lte: now },
      },
      data: {
        draftStatus: 'DRAFT',
        draftSubmittedAt: null,
        draftReviewExpiresAt: null,
        draftRejectionReason: null,
        draftAutoReturnedReason: scheduleExpiredReason,
      },
    });
    const aboutTimeoutExpired = await this.prisma.aboutPage.updateMany({
      where: {
        id: 'default',
        draftStatus: 'PENDING_REVIEW',
        draftReviewExpiresAt: { lte: now },
      },
      data: {
        draftStatus: 'DRAFT',
        draftSubmittedAt: null,
        draftReviewExpiresAt: null,
        draftRejectionReason: null,
        draftAutoReturnedReason: timeoutReason,
      },
    });
    const aboutDraftsCount =
      aboutScheduleExpired.count + aboutTimeoutExpired.count;

    if (postsCount + postDraftsCount > 0) {
      this.contentEvents.notify('posts');
    }
    if (brandsCount > 0) {
      this.contentEvents.notify('brands');
    }
    if (bannersCount > 0) {
      this.contentEvents.notify('banners');
    }
    if (jobsCount > 0) {
      this.contentEvents.notify('careers');
    }
    if (aboutDraftsCount > 0) {
      this.contentEvents.notify('about');
    }

    return {
      posts: postsCount,
      postDrafts: postDraftsCount,
      brands: brandsCount,
      banners: bannersCount,
      jobs: jobsCount,
      aboutDrafts: aboutDraftsCount,
    };
  }

  /**
   * Tự động áp dụng bản nháp Trang Giới thiệu đã được ADMIN phê duyệt hẹn giờ khi đến hạn.
   */
  async applyApprovedAboutDrafts(now: Date = new Date()): Promise<boolean> {
    const about = await this.prisma.aboutPage.findUnique({
      where: { id: 'default' },
    });
    if (
      !about ||
      !about.draftApprovedToApplyAt ||
      about.draftApprovedToApplyAt.getTime() > now.getTime() ||
      !about.pendingDraft
    ) {
      return false;
    }

    const parsed = AboutPageContentSchema.safeParse(about.pendingDraft);
    if (!parsed.success) {
      return false;
    }

    const payload = parsed.data;
    const cas = await this.prisma.aboutPage.updateMany({
      where: {
        id: 'default',
        draftApprovedToApplyAt: { not: null, lte: now },
      },
      data: {
        heroImageUrl: payload.heroImageUrl,
        heroTitleVi: payload.heroTitleVi,
        heroTitleEn: payload.heroTitleEn,
        heroSubtitleVi: payload.heroSubtitleVi,
        heroSubtitleEn: payload.heroSubtitleEn,
        storyTitleVi: payload.storyTitleVi,
        storyTitleEn: payload.storyTitleEn,
        storyContentVi: payload.storyContentVi,
        storyContentEn: payload.storyContentEn,
        storyImageUrl: payload.storyImageUrl,
        stats: payload.stats as Prisma.InputJsonValue,
        visionTitleVi: payload.visionTitleVi,
        visionTitleEn: payload.visionTitleEn,
        visionBodyVi: payload.visionBodyVi,
        visionBodyEn: payload.visionBodyEn,
        missionTitleVi: payload.missionTitleVi,
        missionTitleEn: payload.missionTitleEn,
        missionBodyVi: payload.missionBodyVi,
        missionBodyEn: payload.missionBodyEn,
        coreValues: payload.coreValues as Prisma.InputJsonValue,
        futurePlans: payload.futurePlans as Prisma.InputJsonValue,
        updatedById: about.draftUpdatedById ?? about.updatedById,
        pendingDraft: Prisma.DbNull,
        draftStatus: null,
        draftScheduledAt: null,
        draftSubmittedAt: null,
        draftReviewExpiresAt: null,
        draftRejectionReason: null,
        draftAutoReturnedReason: null,
        draftUpdatedById: null,
        draftApprovedToApplyAt: null,
      },
    });

    if (cas.count > 0) {
      this.contentEvents.notify('about');
      return true;
    }
    return false;
  }
}
