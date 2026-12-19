import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  BrandOption,
  CreateBrandRequest,
  ReorderBrandsRequest,
  UpdateBrandRequest,
} from '@hungphu/shared';
import { isBrandPublic } from '../common/brand-visibility';
import { ContentEventsService } from '../common/content-events.service';
import { generateUniqueSlug } from '../common/slug';
import type { Brand as PrismaBrand } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const emptyToNull = (val: string | null | undefined): string | null => {
  if (!val) {
    return null;
  }
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
};

@Injectable()
export class BrandsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contentEvents: ContentEventsService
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

  async findAllAdmin(): Promise<PrismaBrand[]> {
    return this.prisma.brand.findMany({
      where: { deletedAt: null },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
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
        scheduledAt: true,
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  // Thêm mới mặc định đẩy lên đầu danh sách (sortOrder = 1) và dịch các bản ghi cũ +1
  async create(input: CreateBrandRequest): Promise<PrismaBrand> {
    const scheduledAt = input.isActive ? (input.scheduledAt ?? null) : null;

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
              isActive: input.isActive,
              scheduledAt,
              sortOrder: 1,
            },
          });
        })
    );

    this.contentEvents.notify('brands');
    return created;
  }

  async updateById(id: string, input: UpdateBrandRequest): Promise<PrismaBrand> {
    const existing = await this.prisma.brand.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, isActive: true },
    });

    if (!existing) {
      throw new NotFoundException('Brand not found');
    }

    const nextIsActive = input.isActive ?? existing.isActive;
    const nextScheduledAt =
      nextIsActive === false
        ? null
        : input.scheduledAt !== undefined
          ? input.scheduledAt
          : undefined;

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
        ...(nextScheduledAt !== undefined ? { scheduledAt: nextScheduledAt } : {}),
      },
    });

    this.contentEvents.notify('brands');
    return updated;
  }

  async reorder(input: ReorderBrandsRequest): Promise<PrismaBrand[]> {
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

  async removeById(id: string): Promise<{ message: string }> {
    const existing = await this.prisma.brand.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Brand not found');
    }

    await this.prisma.brand.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    this.contentEvents.notify('brands');
    return { message: 'Brand soft-deleted successfully' };
  }
}
