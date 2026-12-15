import { Injectable, NotFoundException } from '@nestjs/common';
import type { UpdateBrandRequest } from '@hungphu/shared';
import type { Brand as PrismaBrand } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BrandsService {
  constructor(private readonly prisma: PrismaService) {}

  async findPublicAll(): Promise<PrismaBrand[]> {
    return this.prisma.brand.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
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
      orderBy: { sortOrder: 'asc' },
    });
  }

  async updateById(id: string, input: UpdateBrandRequest): Promise<PrismaBrand> {
    const existing = await this.prisma.brand.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Brand not found');
    }

    return this.prisma.brand.update({
      where: { id },
      data: input,
    });
  }
}
