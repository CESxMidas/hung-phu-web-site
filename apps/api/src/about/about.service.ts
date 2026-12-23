import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Optional,
} from '@nestjs/common';
import { z } from 'zod';
import {
  AboutCoreValueItemSchema,
  AboutFutureItemSchema,
  type AboutPage,
  AboutPageContentSchema,
  AboutStatItemSchema,
  type AuthUser,
  DEFAULT_ABOUT_PAGE,
  type ReviewAboutRequest,
  type SubmitAboutReviewRequest,
  type UpdateAboutPageRequest,
} from '@hungphu/shared';
import { ContentEventsService } from '../common/content-events.service';
import { ReviewExpirationService } from '../common/review-expiration.service';
import {
  assertAdminOnlyAction,
  assertFutureScheduleDate,
  buildAutoReturnedReason,
  computeReviewExpiresAt,
  isReviewExpired,
  throwReviewExpiredError,
} from '../common/workflow-policy';
import type { AboutPage as PrismaAboutPage, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const DEFAULT_ABOUT_ID = 'default';

const StatsArraySchema = z.array(AboutStatItemSchema).min(1).max(4);
const CoreValuesArraySchema = z.array(AboutCoreValueItemSchema).min(1).max(6);
const FuturePlansArraySchema = z.array(AboutFutureItemSchema).max(4);

function parseJsonArray<T>(
  raw: unknown,
  schema: { safeParse: (value: unknown) => { success: true; data: T[] } | { success: false } },
  fallback: T[]
): T[] {
  const parsed = schema.safeParse(raw);
  return parsed.success ? parsed.data : fallback;
}

type AboutWithDraftAuthor = PrismaAboutPage & {
  draftUpdatedBy?: { id: string; fullName: string; slug: string } | null;
};

function sanitizeContent(input: UpdateAboutPageRequest) {
  return {
    heroImageUrl: input.heroImageUrl.trim(),
    heroTitleVi: input.heroTitleVi.trim(),
    heroTitleEn: input.heroTitleEn.trim(),
    heroSubtitleVi: input.heroSubtitleVi.trim(),
    heroSubtitleEn: input.heroSubtitleEn.trim(),
    storyTitleVi: input.storyTitleVi.trim(),
    storyTitleEn: input.storyTitleEn.trim(),
    storyContentVi: input.storyContentVi.trim(),
    storyContentEn: input.storyContentEn.trim(),
    storyImageUrl: input.storyImageUrl.trim(),
    stats: input.stats,
    visionTitleVi: input.visionTitleVi.trim(),
    visionTitleEn: input.visionTitleEn.trim(),
    visionBodyVi: input.visionBodyVi.trim(),
    visionBodyEn: input.visionBodyEn.trim(),
    missionTitleVi: input.missionTitleVi.trim(),
    missionTitleEn: input.missionTitleEn.trim(),
    missionBodyVi: input.missionBodyVi.trim(),
    missionBodyEn: input.missionBodyEn.trim(),
    coreValues: input.coreValues,
    futurePlans: input.futurePlans,
  };
}

function toPrismaLiveData(input: UpdateAboutPageRequest) {
  const clean = sanitizeContent(input);
  return {
    ...clean,
    stats: clean.stats as unknown as Prisma.InputJsonValue,
    coreValues: clean.coreValues as unknown as Prisma.InputJsonValue,
    futurePlans: clean.futurePlans as unknown as Prisma.InputJsonValue,
  };
}

function toPublicAboutPage(row: PrismaAboutPage): AboutPage {
  return {
    id: row.id,
    heroImageUrl: row.heroImageUrl,
    heroTitleVi: row.heroTitleVi,
    heroTitleEn: row.heroTitleEn,
    heroSubtitleVi: row.heroSubtitleVi,
    heroSubtitleEn: row.heroSubtitleEn,
    storyTitleVi: row.storyTitleVi,
    storyTitleEn: row.storyTitleEn,
    storyContentVi: row.storyContentVi,
    storyContentEn: row.storyContentEn,
    storyImageUrl: row.storyImageUrl,
    stats: parseJsonArray(row.stats, StatsArraySchema, DEFAULT_ABOUT_PAGE.stats),
    visionTitleVi: row.visionTitleVi,
    visionTitleEn: row.visionTitleEn,
    visionBodyVi: row.visionBodyVi,
    visionBodyEn: row.visionBodyEn,
    missionTitleVi: row.missionTitleVi,
    missionTitleEn: row.missionTitleEn,
    missionBodyVi: row.missionBodyVi,
    missionBodyEn: row.missionBodyEn,
    coreValues: parseJsonArray(
      row.coreValues,
      CoreValuesArraySchema,
      DEFAULT_ABOUT_PAGE.coreValues
    ),
    futurePlans: parseJsonArray(
      row.futurePlans,
      FuturePlansArraySchema,
      DEFAULT_ABOUT_PAGE.futurePlans
    ),
    updatedById: row.updatedById,
    updatedAt: row.updatedAt.toISOString(),
    pendingDraft: null,
    draftStatus: null,
    draftScheduledAt: null,
    draftSubmittedAt: null,
    draftReviewExpiresAt: null,
    draftRejectionReason: null,
    draftAutoReturnedReason: null,
    draftUpdatedById: null,
    draftApprovedToApplyAt: null,
    draftUpdatedBy: null,
  };
}

function toAdminAboutPage(row: AboutWithDraftAuthor): AboutPage {
  const base = toPublicAboutPage(row);
  const parsedDraft = row.pendingDraft
    ? AboutPageContentSchema.safeParse(row.pendingDraft)
    : null;

  return {
    ...base,
    pendingDraft: parsedDraft?.success ? parsedDraft.data : null,
    draftStatus: row.draftStatus ?? null,
    draftScheduledAt: row.draftScheduledAt ? row.draftScheduledAt.toISOString() : null,
    draftSubmittedAt: row.draftSubmittedAt ? row.draftSubmittedAt.toISOString() : null,
    draftReviewExpiresAt: row.draftReviewExpiresAt
      ? row.draftReviewExpiresAt.toISOString()
      : null,
    draftRejectionReason: row.draftRejectionReason ?? null,
    draftAutoReturnedReason: row.draftAutoReturnedReason ?? null,
    draftUpdatedById: row.draftUpdatedById ?? null,
    draftApprovedToApplyAt: row.draftApprovedToApplyAt
      ? row.draftApprovedToApplyAt.toISOString()
      : null,
    draftUpdatedBy: row.draftUpdatedBy ?? null,
  };
}

@Injectable()
export class AboutService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contentEvents: ContentEventsService,
    @Optional() private readonly reviewExpiration?: ReviewExpirationService
  ) {}

  async getPublic(): Promise<AboutPage> {
    const now = new Date();
    await this.reviewExpiration?.applyApprovedAboutDrafts(now);

    const row = await this.prisma.aboutPage.findUnique({
      where: { id: DEFAULT_ABOUT_ID },
    });

    if (!row) {
      return DEFAULT_ABOUT_PAGE;
    }

    return toPublicAboutPage(row);
  }

  async getAdmin(): Promise<AboutPage> {
    const now = new Date();
    await this.reviewExpiration?.runSweep(now);

    const row = await this.prisma.aboutPage.findUnique({
      where: { id: DEFAULT_ABOUT_ID },
      include: {
        draftUpdatedBy: {
          select: { id: true, fullName: true, slug: true },
        },
      },
    });

    if (!row) {
      return DEFAULT_ABOUT_PAGE;
    }

    return toAdminAboutPage(row);
  }

  async update(input: UpdateAboutPageRequest, actor: AuthUser): Promise<AboutPage> {
    const clean = sanitizeContent(input);

    if (actor.role === 'ADMIN') {
      const payload = {
        ...toPrismaLiveData(input),
        updatedById: actor.id,
      };

      const saved = await this.prisma.aboutPage.upsert({
        where: { id: DEFAULT_ABOUT_ID },
        create: {
          id: DEFAULT_ABOUT_ID,
          ...payload,
        },
        update: payload,
        include: {
          draftUpdatedBy: {
            select: { id: true, fullName: true, slug: true },
          },
        },
      });

      this.contentEvents.notify('about');
      return toAdminAboutPage(saved);
    }

    // EDITOR lưu thay đổi vào pendingDraft (không chạm nội dung live đang hiển thị)
    const defaultLive = toPrismaLiveData(DEFAULT_ABOUT_PAGE);
    const saved = await this.prisma.aboutPage.upsert({
      where: { id: DEFAULT_ABOUT_ID },
      create: {
        id: DEFAULT_ABOUT_ID,
        ...defaultLive,
        pendingDraft: clean as unknown as Prisma.InputJsonValue,
        draftStatus: 'DRAFT',
        draftRejectionReason: null,
        draftAutoReturnedReason: null,
        draftSubmittedAt: null,
        draftReviewExpiresAt: null,
        draftApprovedToApplyAt: null,
        draftUpdatedById: actor.id,
      },
      update: {
        pendingDraft: clean as unknown as Prisma.InputJsonValue,
        draftStatus: 'DRAFT',
        draftRejectionReason: null,
        draftAutoReturnedReason: null,
        draftSubmittedAt: null,
        draftReviewExpiresAt: null,
        draftApprovedToApplyAt: null,
        draftUpdatedById: actor.id,
      },
      include: {
        draftUpdatedBy: {
          select: { id: true, fullName: true, slug: true },
        },
      },
    });

    this.contentEvents.notify('about');
    return toAdminAboutPage(saved);
  }

  async submitReview(input: SubmitAboutReviewRequest, actor: AuthUser): Promise<AboutPage> {
    const now = new Date();
    const existing = await this.prisma.aboutPage.findUnique({
      where: { id: DEFAULT_ABOUT_ID },
    });

    if (!existing || !existing.pendingDraft) {
      throw new BadRequestException('Hiện chưa có bản sửa nháp Trang Giới thiệu để gửi duyệt');
    }

    const parsedSchedule =
      input.scheduledAt === undefined
        ? existing.draftScheduledAt
        : input.scheduledAt === null
          ? null
          : new Date(input.scheduledAt);
    if (parsedSchedule && Number.isNaN(parsedSchedule.getTime())) {
      throw new BadRequestException('Thời gian đề xuất áp dụng không hợp lệ');
    }
    assertFutureScheduleDate(parsedSchedule, now);

    const saved = await this.prisma.aboutPage.update({
      where: { id: DEFAULT_ABOUT_ID },
      data: {
        draftStatus: 'PENDING_REVIEW',
        draftScheduledAt: parsedSchedule,
        draftSubmittedAt: now,
        draftReviewExpiresAt: computeReviewExpiresAt(now, parsedSchedule),
        draftRejectionReason: null,
        draftAutoReturnedReason: null,
        draftApprovedToApplyAt: null,
        draftUpdatedById: existing.draftUpdatedById ?? actor.id,
      },
      include: {
        draftUpdatedBy: {
          select: { id: true, fullName: true, slug: true },
        },
      },
    });

    this.contentEvents.notify('about');
    return toAdminAboutPage(saved);
  }

  async review(input: ReviewAboutRequest, actor: AuthUser): Promise<AboutPage> {
    assertAdminOnlyAction(actor, 'Chỉ Quản lý (ADMIN) mới có quyền phê duyệt Trang Giới thiệu');
    const now = new Date();
    const existing = await this.prisma.aboutPage.findUnique({
      where: { id: DEFAULT_ABOUT_ID },
    });

    if (!existing || !existing.pendingDraft) {
      throw new BadRequestException('Hiện không có bản sửa nháp Trang Giới thiệu để duyệt');
    }

    if (
      isReviewExpired(
        existing.draftStatus,
        existing.draftReviewExpiresAt,
        existing.draftScheduledAt,
        now
      )
    ) {
      const reason = buildAutoReturnedReason(
        existing.draftReviewExpiresAt,
        existing.draftScheduledAt,
        now
      );
      await this.prisma.aboutPage.update({
        where: { id: DEFAULT_ABOUT_ID },
        data: {
          draftStatus: 'DRAFT',
          draftSubmittedAt: null,
          draftReviewExpiresAt: null,
          draftRejectionReason: null,
          draftAutoReturnedReason: reason,
        },
      });
      this.contentEvents.notify('about');
      throwReviewExpiredError(reason);
    }

    if (input.action === 'PUBLISH_NOW') {
      const parsedDraft = AboutPageContentSchema.safeParse(existing.pendingDraft);
      if (!parsedDraft.success) {
        throw new BadRequestException('Dữ liệu bản sửa nháp Trang Giới thiệu không hợp lệ');
      }
      const saved = await this.prisma.aboutPage.update({
        where: { id: DEFAULT_ABOUT_ID },
        data: {
          ...toPrismaLiveData(parsedDraft.data),
          updatedById: existing.draftUpdatedById ?? actor.id,
          pendingDraft: null as unknown as Prisma.InputJsonValue,
          draftStatus: null,
          draftScheduledAt: null,
          draftSubmittedAt: null,
          draftReviewExpiresAt: null,
          draftRejectionReason: null,
          draftAutoReturnedReason: null,
          draftUpdatedById: null,
          draftApprovedToApplyAt: null,
        },
        include: {
          draftUpdatedBy: {
            select: { id: true, fullName: true, slug: true },
          },
        },
      });
      this.contentEvents.notify('about');
      return toAdminAboutPage(saved);
    }

    if (input.action === 'SCHEDULE') {
      const scheduledAt = new Date(input.scheduledAt ?? '');
      if (Number.isNaN(scheduledAt.getTime())) {
        throw new BadRequestException('Thời gian hẹn lịch áp dụng không hợp lệ');
      }
      assertFutureScheduleDate(scheduledAt, now);

      const saved = await this.prisma.aboutPage.update({
        where: { id: DEFAULT_ABOUT_ID },
        data: {
          draftStatus: null,
          draftScheduledAt: scheduledAt,
          draftApprovedToApplyAt: scheduledAt,
          draftSubmittedAt: null,
          draftReviewExpiresAt: null,
          draftRejectionReason: null,
          draftAutoReturnedReason: null,
        },
        include: {
          draftUpdatedBy: {
            select: { id: true, fullName: true, slug: true },
          },
        },
      });
      this.contentEvents.notify('about');
      return toAdminAboutPage(saved);
    }

    if (input.action === 'REJECT') {
      const saved = await this.prisma.aboutPage.update({
        where: { id: DEFAULT_ABOUT_ID },
        data: {
          draftStatus: 'REJECTED',
          draftRejectionReason: input.rejectionReason?.trim() ?? null,
          draftAutoReturnedReason: null,
          draftSubmittedAt: null,
          draftReviewExpiresAt: null,
          draftApprovedToApplyAt: null,
        },
        include: {
          draftUpdatedBy: {
            select: { id: true, fullName: true, slug: true },
          },
        },
      });
      this.contentEvents.notify('about');
      return toAdminAboutPage(saved);
    }

    // RETURN_TO_DRAFT
    const saved = await this.prisma.aboutPage.update({
      where: { id: DEFAULT_ABOUT_ID },
      data: {
        draftStatus: 'DRAFT',
        draftRejectionReason: null,
        draftAutoReturnedReason: null,
        draftSubmittedAt: null,
        draftReviewExpiresAt: null,
        draftScheduledAt: null,
        draftApprovedToApplyAt: null,
      },
      include: {
        draftUpdatedBy: {
          select: { id: true, fullName: true, slug: true },
        },
      },
    });
    this.contentEvents.notify('about');
    return toAdminAboutPage(saved);
  }

  async unpublishDraft(actor: AuthUser): Promise<AboutPage> {
    const existing = await this.prisma.aboutPage.findUnique({
      where: { id: DEFAULT_ABOUT_ID },
    });

    if (!existing || !existing.pendingDraft) {
      throw new BadRequestException('Hiện không có bản nháp Trang Giới thiệu để thu hồi');
    }

    if (actor.role !== 'ADMIN') {
      if (existing.draftStatus !== 'PENDING_REVIEW') {
        throw new ForbiddenException(
          'Nhân viên chỉ được thu hồi bản nháp Trang Giới thiệu đang chờ duyệt'
        );
      }
      if (existing.draftUpdatedById && existing.draftUpdatedById !== actor.id) {
        throw new ForbiddenException('Nhân viên chỉ được thu hồi bản nháp do chính mình gửi');
      }
    }

    const saved = await this.prisma.aboutPage.update({
      where: { id: DEFAULT_ABOUT_ID },
      data: {
        draftStatus: 'DRAFT',
        draftSubmittedAt: null,
        draftReviewExpiresAt: null,
        draftAutoReturnedReason: null,
        draftApprovedToApplyAt: null,
        ...(actor.role === 'ADMIN' ? { draftScheduledAt: null } : {}),
      },
      include: {
        draftUpdatedBy: {
          select: { id: true, fullName: true, slug: true },
        },
      },
    });

    this.contentEvents.notify('about');
    return toAdminAboutPage(saved);
  }
}
