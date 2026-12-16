import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type {
  CreateBrandRequest,
  ReorderBrandsRequest,
  UpdateBrandRequest,
} from '@hungphu/shared';
import type { Brand as PrismaBrand } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BrandsService {
  constructor(private readonly prisma: PrismaService) {}

  async findPublicAll(): Promise<PrismaBrand[]> {
    return this.prisma.brand.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async findPublicBySlug(slug: string): Promise<PrismaBrand> {
    const brand = await this.prisma.brand.findFirst({
      where: { slug, isActive: true },
    });

    if (!brand) {
      throw new NotFoundException('Brand not found');
    }

    return brand;
  }

  async findAllAdmin(): Promise<PrismaBrand[]> {
    return this.prisma.brand.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async create(input: CreateBrandRequest): Promise<PrismaBrand> {
    const existing = await this.prisma.brand.findUnique({
      where: { slug: input.slug },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('Slug hệ sinh thái đã tồn tại');
    }

    return this.prisma.brand.create({
      data: {
        slug: input.slug,
        nameVi: input.nameVi,
        nameEn: input.nameEn,
        descriptionVi: input.descriptionVi,
        descriptionEn: input.descriptionEn,
        externalUrl: input.externalUrl ?? null,
        logoUrl: input.logoUrl ?? null,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
      },
    });
  }

  async updateById(id: string, input: UpdateBrandRequest): Promise<PrismaBrand> {
    const existing = await this.prisma.brand.findUnique({
      where: { id },
      select: { id: true, slug: true },
    });

    if (!existing) {
      throw new NotFoundException('Brand not found');
    }

    if (input.slug && input.slug !== existing.slug) {
      const slugConflict = await this.prisma.brand.findUnique({
        where: { slug: input.slug },
        select: { id: true },
      });
      if (slugConflict) {
        throw new ConflictException('Slug hệ sinh thái đã tồn tại');
      }
    }

    return this.prisma.brand.update({
      where: { id },
      data: input,
    });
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
    return { message: 'Brand deleted permanently' };
  }
}
