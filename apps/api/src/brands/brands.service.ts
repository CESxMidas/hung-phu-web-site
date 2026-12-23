import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type {
  AuthUser,
  BrandOption,
  CreateBrandRequest,
  ReorderBrandsRequest,
  ReviewContentRequest,
  SubmitContentReviewRequest,
  ToggleContentVisibilityRequest,
  UnpublishContentRequest,
  UpdateBrandRequest,
} from '@hungphu/shared';
import { isBrandPublic, isBrandRecordPublic } from '../common/brand-visibility';
import { ContentEventsService } from '../common/content-events.service';
import { ReviewExpirationService } from '../common/review-expiration.service';
import { generateUniqueSlug } from '../common/slug';
import {
  assertAdminOnlyAction,
  assertCanModifyWorkflowItem,
  assertFutureScheduleDate,
  buildAutoReturnedReason,
  computeReviewExpiresAt,
  isReviewExpired,
  throwReviewExpiredError,
} from '../common/workflow-policy';
import type { Brand as PrismaBrand } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const emptyToNull = (val: string | null | undefined): string | null => {
  if (!val) {
    return null;
  }
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const ADMIN_BRAND_INCLUDE = {
  createdBy: {
    select: {
      id: true,
      fullName: true,
      slug: true,
    },
  },
} as const;

@Injectable()
export class BrandsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contentEvents: ContentEventsService,
    @Optional() private readonly reviewExpiration?: ReviewExpirationService
  ) {}

  async findPublicAll(): Promise<PrismaBrand[]> {
    const now = new Date();
    return this.prisma.brand.findMany({
      where: isBrandPublic(now),
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async findPublicBySlug(slug: string): Promise<PrismaBrand> {
    const now = new Date();
    const brand = await this.prisma.brand.findFirst({
      where: {
        slug,
        ...isBrandPublic(now),
      },
    });

    if (!brand) {
      throw new NotFoundException('Brand not found');
    }

    return brand;
  }

  async findAllAdmin() {
    const now = new Date();
    await this.reviewExpiration?.expireOverdueReviews(now);

    const rows = await this.prisma.brand.findMany({
      where: { deletedAt: null },
      include: ADMIN_BRAND_INCLUDE,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });

    return rows.map((row) => ({
      ...row,
      isPubliclyVisible: isBrandRecordPublic(row, now),
    }));
  }

  async findAllAdminOptions(): Promise<BrandOption[]> {
    return this.prisma.brand.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        slug: true,
        nameVi: true,
        nameEn: true,
        isActive: true,
        status: true,
        scheduledAt: true,
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  // Thêm mới mặc định đẩy lên đầu danh sách (sortOrder = 1) và dịch các bản ghi cũ +1
  async create(input: CreateBrandRequest, actor: AuthUser) {
    const now = new Date();
    const requestedStatus = input.status ?? 'DRAFT';

    if (actor.role !== 'ADMIN' && requestedStatus === 'PUBLISHED') {
      throw new ForbiddenException('Nhân viên không có quyền tự xuất bản Hệ sinh thái');
    }

    const scheduledAt = input.scheduledAt ?? null;
    assertFutureScheduleDate(scheduledAt, now);

    const isActive =
      actor.role === 'ADMIN' ? (input.isActive ?? true) : true;
    const isPending = requestedStatus === 'PENDING_REVIEW';
    const isPublished = requestedStatus === 'PUBLISHED';

    const submittedAt = isPending ? now : null;
    const reviewExpiresAt = isPending
      ? computeReviewExpiresAt(now, scheduledAt)
      : null;
    const publishedAt = isPublished ? (scheduledAt ?? now) : null;

    const created = await generateUniqueSlug(
      input.slug || input.nameVi,
      async (candidate) => {
        // Kiểm tra trùng cả bản ghi đã xóa mềm vì DB giữ unique index trên cột slug
        const existing = await this.prisma.brand.findUnique({
          where: { slug: candidate },
          select: { id: true },
        });
        return Boolean(existing);
      },
      async (uniqueSlug) =>
        this.prisma.$transaction(async (tx) => {
          await tx.brand.updateMany({
            where: { deletedAt: null },
            data: {
              sortOrder: { increment: 1 },
            },
          });

          return tx.brand.create({
            data: {
              slug: uniqueSlug,
              nameVi: input.nameVi,
              nameEn: input.nameEn,
              descriptionVi: input.descriptionVi,
              descriptionEn: input.descriptionEn,
              externalUrl: input.externalUrl ?? null,
              logoUrl: input.logoUrl ?? null,
              galleryUrls: input.galleryUrls ?? [],
              phone: emptyToNull(input.phone),
              openingHoursVi: emptyToNull(input.openingHoursVi),
              openingHoursEn: emptyToNull(input.openingHoursEn),
              addressVi: emptyToNull(input.addressVi),
              addressEn: emptyToNull(input.addressEn),
              isActive,
              status: requestedStatus,
              submittedAt,
              reviewExpiresAt,
              publishedAt,
              scheduledAt,
              createdById: actor.id,
              updatedById: actor.id,
              sortOrder: 1,
            },
            include: ADMIN_BRAND_INCLUDE,
          });
        })
    );

    this.contentEvents.notify('brands');
    return {
      ...created,
      isPubliclyVisible: isBrandRecordPublic(created, now),
    };
  }

  async updateById(id: string, input: UpdateBrandRequest, actor: AuthUser) {
    const now = new Date();
    const existing = await this.prisma.brand.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        status: true,
        isActive: true,
        scheduledAt: true,
        reviewExpiresAt: true,
        createdById: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('Brand not found');
    }

    assertCanModifyWorkflowItem(actor, existing, 'chỉnh sửa');

    if (actor.role !== 'ADMIN' && input.status === 'PUBLISHED') {
      throw new ForbiddenException('Nhân viên không có quyền tự xuất bản Hệ sinh thái');
    }
    if (actor.role !== 'ADMIN' && input.isActive !== undefined) {
      throw new ForbiddenException('Chỉ Quản lý (ADMIN) mới có quyền Ẩn/Hiện Hệ sinh thái');
    }

    if (input.scheduledAt) {
      assertFutureScheduleDate(input.scheduledAt, now);
    }

    let nextStatus = input.status ?? existing.status;
    if (actor.role !== 'ADMIN' && existing.status === 'REJECTED' && input.status === undefined) {
      nextStatus = 'DRAFT';
    }

    const nextScheduledAt =
      input.scheduledAt !== undefined ? input.scheduledAt : existing.scheduledAt;

    let statusTimingPatch: Record<string, unknown> = {};
    if (nextStatus === 'PENDING_REVIEW') {
      const submittedAt = existing.status === 'PENDING_REVIEW' ? undefined : now;
      statusTimingPatch = {
        ...(submittedAt ? { submittedAt } : {}),
        reviewExpiresAt: computeReviewExpiresAt(now, nextScheduledAt),
        rejectionReason: null,
        autoReturnedReason: null,
      };
    } else if (nextStatus === 'PUBLISHED' && existing.status !== 'PUBLISHED') {
      statusTimingPatch = {
        publishedAt: nextScheduledAt ?? now,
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

    const updated = await this.prisma.brand.update({
      where: { id },
      data: {
        ...(input.nameVi !== undefined ? { nameVi: input.nameVi } : {}),
        ...(input.nameEn !== undefined ? { nameEn: input.nameEn } : {}),
        ...(input.descriptionVi !== undefined ? { descriptionVi: input.descriptionVi } : {}),
        ...(input.descriptionEn !== undefined ? { descriptionEn: input.descriptionEn } : {}),
        ...(input.externalUrl !== undefined ? { externalUrl: input.externalUrl } : {}),
        ...(input.logoUrl !== undefined ? { logoUrl: input.logoUrl } : {}),
        ...(input.galleryUrls !== undefined ? { galleryUrls: input.galleryUrls } : {}),
        ...(input.phone !== undefined ? { phone: emptyToNull(input.phone) } : {}),
        ...(input.openingHoursVi !== undefined
          ? { openingHoursVi: emptyToNull(input.openingHoursVi) }
          : {}),
        ...(input.openingHoursEn !== undefined
          ? { openingHoursEn: emptyToNull(input.openingHoursEn) }
          : {}),
        ...(input.addressVi !== undefined ? { addressVi: emptyToNull(input.addressVi) } : {}),
        ...(input.addressEn !== undefined ? { addressEn: emptyToNull(input.addressEn) } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
        ...(input.scheduledAt !== undefined ? { scheduledAt: input.scheduledAt } : {}),
        ...(nextStatus !== existing.status ? { status: nextStatus } : {}),
        ...statusTimingPatch,
        updatedById: actor.id,
      },
      include: ADMIN_BRAND_INCLUDE,
    });

    this.contentEvents.notify('brands');
    return {
      ...updated,
      isPubliclyVisible: isBrandRecordPublic(updated, now),
    };
  }

  async submitReview(id: string, input: SubmitContentReviewRequest, actor: AuthUser) {
    const now = new Date();
    const existing = await this.prisma.brand.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, status: true, scheduledAt: true, createdById: true },
    });
    if (!existing) {
      throw new NotFoundException('Brand not found');
    }

    assertCanModifyWorkflowItem(actor, existing, 'gửi duyệt');
    if (existing.status === 'PUBLISHED') {
      throw new BadRequestException('Hệ sinh thái đã ở trạng thái xuất bản');
    }

    const parsedSchedule =
      input.scheduledAt === undefined
        ? existing.scheduledAt
        : input.scheduledAt === null
          ? null
          : new Date(input.scheduledAt);
    if (parsedSchedule && Number.isNaN(parsedSchedule.getTime())) {
      throw new BadRequestException('Thời gian hẹn lịch không hợp lệ');
    }
    assertFutureScheduleDate(parsedSchedule, now);

    const updated = await this.prisma.brand.update({
      where: { id },
      data: {
        status: 'PENDING_REVIEW',
        scheduledAt: parsedSchedule,
        submittedAt: now,
        reviewExpiresAt: computeReviewExpiresAt(now, parsedSchedule),
        rejectionReason: null,
        autoReturnedReason: null,
        updatedById: actor.id,
      },
      include: ADMIN_BRAND_INCLUDE,
    });

    this.contentEvents.notify('brands');
    return {
      ...updated,
      isPubliclyVisible: isBrandRecordPublic(updated, now),
    };
  }

  async reviewById(id: string, input: ReviewContentRequest, actor: AuthUser) {
    assertAdminOnlyAction(actor, 'Chỉ Quản lý (ADMIN) mới có quyền phê duyệt Hệ sinh thái');
    const now = new Date();
    const existing = await this.prisma.brand.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, status: true, reviewExpiresAt: true, scheduledAt: true },
    });
    if (!existing) {
      throw new NotFoundException('Brand not found');
    }

    if (
      isReviewExpired(existing.status, existing.reviewExpiresAt, existing.scheduledAt, now)
    ) {
      const reason = buildAutoReturnedReason(
        existing.reviewExpiresAt,
        existing.scheduledAt,
        now
      );
      await this.prisma.brand.updateMany({
        where: { id, status: 'PENDING_REVIEW', deletedAt: null },
        data: {
          status: 'DRAFT',
          submittedAt: null,
          reviewExpiresAt: null,
          rejectionReason: null,
          autoReturnedReason: reason,
        },
      });
      this.contentEvents.notify('brands');
      throwReviewExpiredError(reason);
    }

    let data: Record<string, unknown>;
    if (input.action === 'PUBLISH_NOW') {
      data = {
        status: 'PUBLISHED',
        isActive: true,
        scheduledAt: null,
        publishedAt: now,
        rejectionReason: null,
        autoReturnedReason: null,
        submittedAt: null,
        reviewExpiresAt: null,
      };
    } else if (input.action === 'SCHEDULE') {
      const scheduledAt = new Date(input.scheduledAt ?? '');
      if (Number.isNaN(scheduledAt.getTime())) {
        throw new BadRequestException('Thời gian hẹn lịch không hợp lệ');
      }
      assertFutureScheduleDate(scheduledAt, now);
      data = {
        status: 'PUBLISHED',
        isActive: true,
        scheduledAt,
        publishedAt: scheduledAt,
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
        scheduledAt: null,
      };
    }

    const updated = await this.prisma.brand.update({
      where: { id },
      data: {
        ...data,
        updatedById: actor.id,
      },
      include: ADMIN_BRAND_INCLUDE,
    });

    this.contentEvents.notify('brands');
    return {
      ...updated,
      isPubliclyVisible: isBrandRecordPublic(updated, now),
    };
  }

  async unpublishById(id: string, _input: UnpublishContentRequest, actor: AuthUser) {
    const now = new Date();
    const existing = await this.prisma.brand.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, status: true, createdById: true },
    });
    if (!existing) {
      throw new NotFoundException('Brand not found');
    }

    if (actor.role !== 'ADMIN') {
      if (existing.status !== 'PENDING_REVIEW') {
        throw new ForbiddenException(
          'Chỉ Quản lý (ADMIN) mới có quyền gỡ mục đã xuất bản về Nháp'
        );
      }
      if (existing.createdById && existing.createdById !== actor.id) {
        throw new ForbiddenException('Nhân viên chỉ được thu hồi mục do chính mình tạo');
      }
    }

    const updated = await this.prisma.brand.update({
      where: { id },
      data: {
        status: 'DRAFT',
        submittedAt: null,
        reviewExpiresAt: null,
        autoReturnedReason: null,
        publishedAt: null,
        ...(actor.role === 'ADMIN' ? { scheduledAt: null } : {}),
        updatedById: actor.id,
      },
      include: ADMIN_BRAND_INCLUDE,
    });

    this.contentEvents.notify('brands');
    return {
      ...updated,
      isPubliclyVisible: isBrandRecordPublic(updated, now),
    };
  }

  async toggleVisibilityById(
    id: string,
    input: ToggleContentVisibilityRequest,
    actor: AuthUser
  ) {
    assertAdminOnlyAction(actor, 'Chỉ Quản lý (ADMIN) mới có quyền Ẩn/Hiện Hệ sinh thái');
    const now = new Date();
    const existing = await this.prisma.brand.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Brand not found');
    }

    const updated = await this.prisma.brand.update({
      where: { id },
      data: {
        isActive: input.isActive,
        updatedById: actor.id,
      },
      include: ADMIN_BRAND_INCLUDE,
    });

    this.contentEvents.notify('brands');
    return {
      ...updated,
      isPubliclyVisible: isBrandRecordPublic(updated, now),
    };
  }

  async reorder(input: ReorderBrandsRequest) {
    await this.prisma.$transaction(
      input.items.map((item) =>
        this.prisma.brand.updateMany({
          where: { id: item.id, deletedAt: null },
          data: { sortOrder: item.sortOrder },
        })
      )
    );

    this.contentEvents.notify('brands');
    return this.findAllAdmin();
  }

  async removeById(id: string, actor: AuthUser): Promise<{ message: string }> {
    const existing = await this.prisma.brand.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, status: true, createdById: true },
    });

    if (!existing) {
      throw new NotFoundException('Brand not found');
    }

    assertCanModifyWorkflowItem(actor, existing, 'xóa');
    if (actor.role !== 'ADMIN' && existing.status === 'PENDING_REVIEW') {
      throw new ForbiddenException(
        'Nhân viên chỉ được xóa Hệ sinh thái ở trạng thái Nháp hoặc Bị từ chối'
      );
    }

    await this.prisma.brand.update({
      where: { id },
      data: { deletedAt: new Date(), updatedById: actor.id },
    });
    this.contentEvents.notify('brands');
    return { message: 'Brand soft-deleted successfully' };
  }
}
