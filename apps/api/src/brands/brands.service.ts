import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  CreateBrandRequest,
  ReorderBrandsRequest,
  UpdateBrandRequest,
} from '@hungphu/shared';
import { ContentEventsService } from '../common/content-events.service';
import type { Brand as PrismaBrand } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BrandsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contentEvents: ContentEventsService
  ) {}

  // Chỉ hiển thị các hệ sinh thái đang bật và đã đến (hoặc không có) thời điểm hẹn giờ
  async findPublicAll(): Promise<PrismaBrand[]> {
    const now = new Date();
    return this.prisma.brand.findMany({
      where: {
        isActive: true,
        OR: [{ scheduledAt: null }, { scheduledAt: { lte: now } }],
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async findPublicBySlug(slug: string): Promise<PrismaBrand> {
    const now = new Date();
    const brand = await this.prisma.brand.findFirst({
      where: {
        slug,
        isActive: true,
        OR: [{ scheduledAt: null }, { scheduledAt: { lte: now } }],
      },
    });

    if (!brand) {
      throw new NotFoundException('Brand not found');
    }

    return brand;
  }

  async findAllAdmin(): Promise<PrismaBrand[]> {
    return this.prisma.brand.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  private async ensureUniqueSlug(baseSlug: string, excludeId?: string): Promise<string> {
    let candidate = baseSlug;
    let suffix = 2;

    while (true) {
      const existing = await this.prisma.brand.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });

      if (!existing || (excludeId && existing.id === excludeId)) {
        return candidate;
      }

      candidate = `${baseSlug}-${suffix}`;
      suffix += 1;
    }
  }

  // Thêm mới mặc định đẩy lên đầu danh sách (sortOrder = 1) và dịch các bản ghi cũ +1
  async create(input: CreateBrandRequest): Promise<PrismaBrand> {
    const uniqueSlug = await this.ensureUniqueSlug(input.slug);
    const scheduledAt = input.isActive ? (input.scheduledAt ?? null) : null;

    const created = await this.prisma.$transaction(async (tx) => {
      await tx.brand.updateMany({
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
          isActive: input.isActive,
          scheduledAt,
          sortOrder: 1,
        },
      });
    });

    this.contentEvents.notify('brands');
    return created;
  }

  async updateById(id: string, input: UpdateBrandRequest): Promise<PrismaBrand> {
    const existing = await this.prisma.brand.findUnique({
      where: { id },
      select: { id: true, slug: true, isActive: true },
    });

    if (!existing) {
      throw new NotFoundException('Brand not found');
    }

    const nextSlug =
      input.slug && input.slug !== existing.slug
        ? await this.ensureUniqueSlug(input.slug, id)
        : input.slug;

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
        ...input,
        ...(nextSlug !== undefined ? { slug: nextSlug } : {}),
        ...(nextScheduledAt !== undefined ? { scheduledAt: nextScheduledAt } : {}),
      },
    });

    this.contentEvents.notify('brands');
    return updated;
  }

  async reorder(input: ReorderBrandsRequest): Promise<PrismaBrand[]> {
    await this.prisma.$transaction(
      input.items.map((item) =>
        this.prisma.brand.update({
          where: { id: item.id },
          data: { sortOrder: item.sortOrder },
        })
      )
    );

    this.contentEvents.notify('brands');
    return this.findAllAdmin();
  }

  async removeById(id: string): Promise<{ message: string }> {
    const existing = await this.prisma.brand.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Brand not found');
    }

    await this.prisma.brand.delete({ where: { id } });
    this.contentEvents.notify('brands');
    return { message: 'Brand deleted permanently' };
  }
}
