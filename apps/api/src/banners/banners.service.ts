import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type {
  AuthUser,
  BannerPlacement,
  CreateBannerRequest,
  ReorderBannersRequest,
  ReviewContentRequest,
  SubmitContentReviewRequest,
  ToggleContentVisibilityRequest,
  UnpublishContentRequest,
  UpdateBannerRequest,
} from '@hungphu/shared';
import { isBannerPublic, isBannerRecordPublic } from '../common/banner-visibility';
import { ContentEventsService } from '../common/content-events.service';
import { ReviewExpirationService } from '../common/review-expiration.service';
import {
  assertAdminOnlyAction,
  assertCanModifyWorkflowItem,
  assertFutureScheduleDate,
  buildAutoReturnedReason,
  computeReviewExpiresAt,
  isReviewExpired,
  throwReviewExpiredError,
} from '../common/workflow-policy';
import type { Banner as PrismaBanner } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

function normalizeOptionalString(value: string | null | undefined): string | null | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value === null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

const ADMIN_BANNER_INCLUDE = {
  createdBy: {
    select: {
      id: true,
      fullName: true,
      slug: true,
    },
  },
} as const;

@Injectable()
export class BannersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contentEvents: ContentEventsService,
    @Optional() private readonly reviewExpiration?: ReviewExpirationService
  ) {}

  async findPublicAll(placement: BannerPlacement = 'HOME_HERO'): Promise<PrismaBanner[]> {
    const now = new Date();
    return this.prisma.banner.findMany({
      where: isBannerPublic(now, placement),
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async findAllAdmin() {
    const now = new Date();
    await this.reviewExpiration?.expireOverdueReviews(now);

    const rows = await this.prisma.banner.findMany({
      where: { deletedAt: null },
      include: ADMIN_BANNER_INCLUDE,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });

    return rows.map((row) => ({
      ...row,
      isPubliclyVisible: isBannerRecordPublic(row, now),
    }));
  }

  async create(input: CreateBannerRequest, actor: AuthUser) {
    const now = new Date();
    const requestedStatus = input.status ?? 'DRAFT';

    if (actor.role !== 'ADMIN' && requestedStatus === 'PUBLISHED') {
      throw new ForbiddenException('Nhân viên không có quyền tự xuất bản Banner');
    }

    const startAt = input.startAt ?? null;
    const endAt = input.endAt ?? null;
    if (startAt && endAt && endAt.getTime() <= startAt.getTime()) {
      throw new BadRequestException('Thời gian kết thúc phải sau thời gian bắt đầu');
    }
    assertFutureScheduleDate(startAt, now, 'Thời gian bắt đầu hiển thị phải nằm ở tương lai');
    if (endAt && endAt.getTime() <= now.getTime()) {
      throw new BadRequestException('Thời gian kết thúc hiển thị phải nằm ở tương lai');
    }

    const isActive =
      actor.role === 'ADMIN' ? (input.isActive ?? true) : true;
    const isPending = requestedStatus === 'PENDING_REVIEW';
    const isPublished = requestedStatus === 'PUBLISHED';

    const submittedAt = isPending ? now : null;
    const reviewExpiresAt = isPending ? computeReviewExpiresAt(now, startAt) : null;
    const publishedAt = isPublished ? (startAt ?? now) : null;

    const created = await this.prisma.$transaction(async (tx) => {
      await tx.banner.updateMany({
        where: { deletedAt: null, placement: input.placement },
        data: { sortOrder: { increment: 1 } },
      });

      return tx.banner.create({
        data: {
          placement: input.placement,
          displayMode: input.displayMode,
          imageUrlVi: input.imageUrlVi.trim(),
          imageUrlEn: normalizeOptionalString(input.imageUrlEn) ?? null,
          mobileImageUrlVi: normalizeOptionalString(input.mobileImageUrlVi) ?? null,
          mobileImageUrlEn: normalizeOptionalString(input.mobileImageUrlEn) ?? null,
          badgeVi: normalizeOptionalString(input.badgeVi) ?? null,
          badgeEn: normalizeOptionalString(input.badgeEn) ?? null,
          titleVi: input.titleVi.trim(),
          titleEn: input.titleEn.trim(),
          subtitleVi: normalizeOptionalString(input.subtitleVi) ?? null,
          subtitleEn: normalizeOptionalString(input.subtitleEn) ?? null,
          ctaLabelVi: normalizeOptionalString(input.ctaLabelVi) ?? null,
          ctaLabelEn: normalizeOptionalString(input.ctaLabelEn) ?? null,
          ctaHref: normalizeOptionalString(input.ctaHref) ?? null,
          secondaryCtaLabelVi: normalizeOptionalString(input.secondaryCtaLabelVi) ?? null,
          secondaryCtaLabelEn: normalizeOptionalString(input.secondaryCtaLabelEn) ?? null,
          secondaryCtaHref: normalizeOptionalString(input.secondaryCtaHref) ?? null,
          openInNewTab: input.openInNewTab,
          textAlign: input.textAlign,
          isActive,
          status: requestedStatus,
          submittedAt,
          reviewExpiresAt,
          publishedAt,
          startAt,
          endAt,
          createdById: actor.id,
          updatedById: actor.id,
          sortOrder: 1,
        },
        include: ADMIN_BANNER_INCLUDE,
      });
    });

    this.contentEvents.notify('banners');
    return {
      ...created,
      isPubliclyVisible: isBannerRecordPublic(created, now),
    };
  }

  async updateById(id: string, input: UpdateBannerRequest, actor: AuthUser) {
    const now = new Date();
    const existing = await this.prisma.banner.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        status: true,
        startAt: true,
        endAt: true,
        createdById: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('Banner not found');
    }

    assertCanModifyWorkflowItem(actor, existing, 'chỉnh sửa');

    if (actor.role !== 'ADMIN' && input.status === 'PUBLISHED') {
      throw new ForbiddenException('Nhân viên không có quyền tự xuất bản Banner');
    }
    if (actor.role !== 'ADMIN' && input.isActive !== undefined) {
      throw new ForbiddenException('Chỉ Quản lý (ADMIN) mới có quyền Ẩn/Hiện Banner');
    }

    const nextStartAt = input.startAt !== undefined ? input.startAt : existing.startAt;
    const nextEndAt = input.endAt !== undefined ? input.endAt : existing.endAt;
    if (nextStartAt && nextEndAt && nextEndAt.getTime() <= nextStartAt.getTime()) {
      throw new BadRequestException('Thời gian kết thúc phải sau thời gian bắt đầu');
    }
    if (input.startAt) {
      assertFutureScheduleDate(input.startAt, now, 'Thời gian bắt đầu hiển thị phải nằm ở tương lai');
    }

    let nextStatus = input.status ?? existing.status;
    if (actor.role !== 'ADMIN' && existing.status === 'REJECTED' && input.status === undefined) {
      nextStatus = 'DRAFT';
    }

    let statusTimingPatch: Record<string, unknown> = {};
    if (nextStatus === 'PENDING_REVIEW') {
      const submittedAt = existing.status === 'PENDING_REVIEW' ? undefined : now;
      statusTimingPatch = {
        ...(submittedAt ? { submittedAt } : {}),
        reviewExpiresAt: computeReviewExpiresAt(now, nextStartAt),
        rejectionReason: null,
        autoReturnedReason: null,
      };
    } else if (nextStatus === 'PUBLISHED' && existing.status !== 'PUBLISHED') {
      statusTimingPatch = {
        publishedAt: nextStartAt ?? now,
        submittedAt: null,
        reviewExpiresAt: null,
        rejectionReason: null,
        autoReturnedReason: null,
      };
    } else if (nextStatus === 'DRAFT' && existing.status !== 'DRAFT') {
      statusTimingPatch = {
        submittedAt: null,
        reviewExpiresAt: null,
        rejectionReason: null,
        autoReturnedReason: null,
      };
    } else {
      statusTimingPatch = {
        autoReturnedReason: null,
      };
    }

    const updated = await this.prisma.banner.update({
      where: { id },
      data: {
        ...(input.placement !== undefined ? { placement: input.placement } : {}),
        ...(input.displayMode !== undefined ? { displayMode: input.displayMode } : {}),
        ...(input.imageUrlVi !== undefined ? { imageUrlVi: input.imageUrlVi.trim() } : {}),
        ...(input.imageUrlEn !== undefined
          ? { imageUrlEn: normalizeOptionalString(input.imageUrlEn) }
          : {}),
        ...(input.mobileImageUrlVi !== undefined
          ? { mobileImageUrlVi: normalizeOptionalString(input.mobileImageUrlVi) }
          : {}),
        ...(input.mobileImageUrlEn !== undefined
          ? { mobileImageUrlEn: normalizeOptionalString(input.mobileImageUrlEn) }
          : {}),
        ...(input.badgeVi !== undefined
          ? { badgeVi: normalizeOptionalString(input.badgeVi) }
          : {}),
        ...(input.badgeEn !== undefined
          ? { badgeEn: normalizeOptionalString(input.badgeEn) }
          : {}),
        ...(input.titleVi !== undefined ? { titleVi: input.titleVi.trim() } : {}),
        ...(input.titleEn !== undefined ? { titleEn: input.titleEn.trim() } : {}),
        ...(input.subtitleVi !== undefined
          ? { subtitleVi: normalizeOptionalString(input.subtitleVi) }
          : {}),
        ...(input.subtitleEn !== undefined
          ? { subtitleEn: normalizeOptionalString(input.subtitleEn) }
          : {}),
        ...(input.ctaLabelVi !== undefined
          ? { ctaLabelVi: normalizeOptionalString(input.ctaLabelVi) }
          : {}),
        ...(input.ctaLabelEn !== undefined
          ? { ctaLabelEn: normalizeOptionalString(input.ctaLabelEn) }
          : {}),
        ...(input.ctaHref !== undefined
          ? { ctaHref: normalizeOptionalString(input.ctaHref) }
          : {}),
        ...(input.secondaryCtaLabelVi !== undefined
          ? { secondaryCtaLabelVi: normalizeOptionalString(input.secondaryCtaLabelVi) }
          : {}),
        ...(input.secondaryCtaLabelEn !== undefined
          ? { secondaryCtaLabelEn: normalizeOptionalString(input.secondaryCtaLabelEn) }
          : {}),
        ...(input.secondaryCtaHref !== undefined
          ? { secondaryCtaHref: normalizeOptionalString(input.secondaryCtaHref) }
          : {}),
        ...(input.openInNewTab !== undefined ? { openInNewTab: input.openInNewTab } : {}),
        ...(input.textAlign !== undefined ? { textAlign: input.textAlign } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.startAt !== undefined ? { startAt: input.startAt } : {}),
        ...(input.endAt !== undefined ? { endAt: input.endAt } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
        ...(nextStatus !== existing.status ? { status: nextStatus } : {}),
        ...statusTimingPatch,
        updatedById: actor.id,
      },
      include: ADMIN_BANNER_INCLUDE,
    });

    this.contentEvents.notify('banners');
    return {
      ...updated,
      isPubliclyVisible: isBannerRecordPublic(updated, now),
    };
  }

  async submitReview(id: string, input: SubmitContentReviewRequest, actor: AuthUser) {
    const now = new Date();
    const existing = await this.prisma.banner.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, status: true, startAt: true, endAt: true, createdById: true },
    });
    if (!existing) {
      throw new NotFoundException('Banner not found');
    }

    assertCanModifyWorkflowItem(actor, existing, 'gửi duyệt');
    if (existing.status === 'PUBLISHED') {
      throw new BadRequestException('Banner đã ở trạng thái xuất bản');
    }

    const nextStartAt =
      input.scheduledAt === undefined
        ? existing.startAt
        : input.scheduledAt === null
          ? null
          : new Date(input.scheduledAt);
    if (nextStartAt && Number.isNaN(nextStartAt.getTime())) {
      throw new BadRequestException('Thời gian bắt đầu không hợp lệ');
    }
    assertFutureScheduleDate(nextStartAt, now, 'Thời gian bắt đầu hiển thị phải nằm ở tương lai');
    if (nextStartAt && existing.endAt && existing.endAt.getTime() <= nextStartAt.getTime()) {
      throw new BadRequestException('Thời gian kết thúc phải sau thời gian bắt đầu');
    }

    const updated = await this.prisma.banner.update({
      where: { id },
      data: {
        status: 'PENDING_REVIEW',
        startAt: nextStartAt,
        submittedAt: now,
        reviewExpiresAt: computeReviewExpiresAt(now, nextStartAt),
        rejectionReason: null,
        autoReturnedReason: null,
        updatedById: actor.id,
      },
      include: ADMIN_BANNER_INCLUDE,
    });

    this.contentEvents.notify('banners');
    return {
      ...updated,
      isPubliclyVisible: isBannerRecordPublic(updated, now),
    };
  }

  async reviewById(id: string, input: ReviewContentRequest, actor: AuthUser) {
    assertAdminOnlyAction(actor, 'Chỉ Quản lý (ADMIN) mới có quyền phê duyệt Banner');
    const now = new Date();
    const existing = await this.prisma.banner.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, status: true, reviewExpiresAt: true, startAt: true, endAt: true },
    });
    if (!existing) {
      throw new NotFoundException('Banner not found');
    }

    if (isReviewExpired(existing.status, existing.reviewExpiresAt, existing.startAt, now)) {
      const reason = buildAutoReturnedReason(
        existing.reviewExpiresAt,
        existing.startAt,
        now
      );
      await this.prisma.banner.updateMany({
        where: { id, status: 'PENDING_REVIEW', deletedAt: null },
        data: {
          status: 'DRAFT',
          submittedAt: null,
          reviewExpiresAt: null,
          rejectionReason: null,
          autoReturnedReason: reason,
        },
      });
      this.contentEvents.notify('banners');
      throwReviewExpiredError(reason);
    }

    let data: Record<string, unknown>;
    if (input.action === 'PUBLISH_NOW') {
      const clearExpiredEnd =
        existing.endAt && existing.endAt.getTime() <= now.getTime() ? { endAt: null } : {};
      data = {
        status: 'PUBLISHED',
        isActive: true,
        startAt: null,
        ...clearExpiredEnd,
        publishedAt: now,
        rejectionReason: null,
        autoReturnedReason: null,
        submittedAt: null,
        reviewExpiresAt: null,
      };
    } else if (input.action === 'SCHEDULE') {
      const startAt = new Date(input.scheduledAt ?? '');
      if (Number.isNaN(startAt.getTime())) {
        throw new BadRequestException('Thời gian hẹn lịch không hợp lệ');
      }
      assertFutureScheduleDate(startAt, now, 'Thời gian hẹn lịch hiển thị phải nằm ở tương lai');
      if (existing.endAt && existing.endAt.getTime() <= startAt.getTime()) {
        throw new BadRequestException('Thời gian kết thúc hiện tại đang sớm hơn thời điểm hẹn lịch bắt đầu');
      }
      data = {
        status: 'PUBLISHED',
        isActive: true,
        startAt,
        publishedAt: startAt,
        rejectionReason: null,
        autoReturnedReason: null,
        submittedAt: null,
        reviewExpiresAt: null,
      };
    } else if (input.action === 'REJECT') {
      data = {
        status: 'REJECTED',
        rejectionReason: input.rejectionReason?.trim() ?? null,
        autoReturnedReason: null,
        submittedAt: null,
        reviewExpiresAt: null,
        publishedAt: null,
      };
    } else {
      data = {
        status: 'DRAFT',
        rejectionReason: null,
        autoReturnedReason: null,
        submittedAt: null,
        reviewExpiresAt: null,
        publishedAt: null,
        startAt: null,
      };
    }

    const updated = await this.prisma.banner.update({
      where: { id },
      data: {
        ...data,
        updatedById: actor.id,
      },
      include: ADMIN_BANNER_INCLUDE,
    });

    this.contentEvents.notify('banners');
    return {
      ...updated,
      isPubliclyVisible: isBannerRecordPublic(updated, now),
    };
  }

  async unpublishById(id: string, _input: UnpublishContentRequest, actor: AuthUser) {
    const now = new Date();
    const existing = await this.prisma.banner.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, status: true, createdById: true },
    });
    if (!existing) {
      throw new NotFoundException('Banner not found');
    }

    if (actor.role !== 'ADMIN') {
      if (existing.status !== 'PENDING_REVIEW') {
        throw new ForbiddenException(
          'Chỉ Quản lý (ADMIN) mới có quyền gỡ Banner đã xuất bản về Nháp'
        );
      }
      if (existing.createdById && existing.createdById !== actor.id) {
        throw new ForbiddenException('Nhân viên chỉ được thu hồi Banner do chính mình tạo');
      }
    }

    const updated = await this.prisma.banner.update({
      where: { id },
      data: {
        status: 'DRAFT',
        submittedAt: null,
        reviewExpiresAt: null,
        autoReturnedReason: null,
        publishedAt: null,
        ...(actor.role === 'ADMIN' ? { startAt: null } : {}),
        updatedById: actor.id,
      },
      include: ADMIN_BANNER_INCLUDE,
    });

    this.contentEvents.notify('banners');
    return {
      ...updated,
      isPubliclyVisible: isBannerRecordPublic(updated, now),
    };
  }

  async toggleVisibilityById(
    id: string,
    input: ToggleContentVisibilityRequest,
    actor: AuthUser
  ) {
    assertAdminOnlyAction(actor, 'Chỉ Quản lý (ADMIN) mới có quyền Ẩn/Hiện Banner');
    const now = new Date();
    const existing = await this.prisma.banner.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Banner not found');
    }

    const updated = await this.prisma.banner.update({
      where: { id },
      data: {
        isActive: input.isActive,
        updatedById: actor.id,
      },
      include: ADMIN_BANNER_INCLUDE,
    });

    this.contentEvents.notify('banners');
    return {
      ...updated,
      isPubliclyVisible: isBannerRecordPublic(updated, now),
    };
  }

  async reorder(input: ReorderBannersRequest) {
    await this.prisma.$transaction(
      input.items.map((item) =>
        this.prisma.banner.updateMany({
          where: { id: item.id, deletedAt: null },
          data: { sortOrder: item.sortOrder },
        })
      )
    );

    this.contentEvents.notify('banners');
    return this.findAllAdmin();
  }

  async removeById(id: string, actor: AuthUser): Promise<{ message: string }> {
    const existing = await this.prisma.banner.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, status: true, createdById: true },
    });

    if (!existing) {
      throw new NotFoundException('Banner not found');
    }

    assertCanModifyWorkflowItem(actor, existing, 'xóa');
    if (actor.role !== 'ADMIN' && existing.status === 'PENDING_REVIEW') {
      throw new ForbiddenException(
        'Nhân viên chỉ được xóa Banner ở trạng thái Nháp hoặc Bị từ chối'
      );
    }

    await this.prisma.banner.update({
      where: { id },
      data: { deletedAt: new Date(), updatedById: actor.id },
    });

    this.contentEvents.notify('banners');
    return { message: 'Banner soft-deleted successfully' };
  }
}
