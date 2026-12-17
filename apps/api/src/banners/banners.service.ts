import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type {
  BannerPlacement,
  CreateBannerRequest,
  ReorderBannersRequest,
  UpdateBannerRequest,
} from '@hungphu/shared';
import { isBannerPublic } from '../common/banner-visibility';
import { ContentEventsService } from '../common/content-events.service';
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

@Injectable()
export class BannersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contentEvents: ContentEventsService
  ) {}

  async findPublicAll(placement: BannerPlacement = 'HOME_HERO'): Promise<PrismaBanner[]> {
    const now = new Date();
    return this.prisma.banner.findMany({
      where: isBannerPublic(now, placement),
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async findAllAdmin(): Promise<PrismaBanner[]> {
    return this.prisma.banner.findMany({
      where: { deletedAt: null },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async create(input: CreateBannerRequest): Promise<PrismaBanner> {
    const startAt = input.startAt ?? null;
    const endAt = input.endAt ?? null;
    if (startAt && endAt && endAt.getTime() <= startAt.getTime()) {
      throw new BadRequestException('Thời gian kết thúc phải sau thời gian bắt đầu');
    }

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
          isActive: input.isActive,
          startAt,
          endAt,
          sortOrder: 1,
        },
      });
    });

    this.contentEvents.notify('banners');
    return created;
  }

  async updateById(id: string, input: UpdateBannerRequest): Promise<PrismaBanner> {
    const existing = await this.prisma.banner.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, startAt: true, endAt: true },
    });

    if (!existing) {
      throw new NotFoundException('Banner not found');
    }

    const nextStartAt = input.startAt !== undefined ? input.startAt : existing.startAt;
    const nextEndAt = input.endAt !== undefined ? input.endAt : existing.endAt;
    if (nextStartAt && nextEndAt && nextEndAt.getTime() <= nextStartAt.getTime()) {
      throw new BadRequestException('Thời gian kết thúc phải sau thời gian bắt đầu');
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
      },
    });

    this.contentEvents.notify('banners');
    return updated;
  }

  async reorder(input: ReorderBannersRequest): Promise<PrismaBanner[]> {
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

  async removeById(id: string): Promise<{ message: string }> {
    const existing = await this.prisma.banner.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Banner not found');
    }

    await this.prisma.banner.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    this.contentEvents.notify('banners');
    return { message: 'Banner soft-deleted successfully' };
  }
}
