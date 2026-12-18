import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CreateBannerRequestSchema } from '@hungphu/shared';
import type { ContentEventsService } from '../common/content-events.service';
import type { PrismaService } from '../prisma/prisma.service';
import { BannersService } from './banners.service';

describe('BannersService & Schema validation', () => {
  const bannerId = '00000000-0000-4000-8000-000000000101';

  const mockContentEvents = {
    notify: jest.fn(),
  } as unknown as ContentEventsService;

  const mockPrisma = {
    $transaction: jest.fn(),
    banner: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };

  let service: BannersService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new BannersService(mockPrisma as unknown as PrismaService, mockContentEvents);
  });

  it('findPublicAll filters active, non-deleted, and within startAt/endAt window', async () => {
    mockPrisma.banner.findMany.mockResolvedValue([]);

    await service.findPublicAll('HOME_HERO');

    expect(mockPrisma.banner.findMany).toHaveBeenCalledWith({
      where: {
        placement: 'HOME_HERO',
        deletedAt: null,
        isActive: true,
        OR: [{ startAt: null }, { startAt: { lte: expect.any(Date) } }],
        AND: [{ OR: [{ endAt: null }, { endAt: { gt: expect.any(Date) } }] }],
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  });

  it('create pushes new banner to sortOrder=1 inside transaction and notifies SSE banners', async () => {
    mockPrisma.$transaction.mockImplementation(
      async (cb: (tx: typeof mockPrisma) => Promise<unknown>) => cb(mockPrisma)
    );
    mockPrisma.banner.updateMany.mockResolvedValue({ count: 2 });
    mockPrisma.banner.create.mockResolvedValue({
      id: bannerId,
      sortOrder: 1,
      titleVi: 'Banner mới',
      titleEn: 'New Banner',
    });

    const created = await service.create({
      placement: 'HOME_HERO',
      displayMode: 'IMAGE_WITH_OVERLAY',
      imageUrlVi: 'https://res.cloudinary.com/demo/image/upload/v1/banner.webp',
      titleVi: 'Banner mới',
      titleEn: 'New Banner',
      ctaHref: '/vi/he-sinh-thai',
      secondaryCtaHref: 'https://example.com',
      openInNewTab: false,
      textAlign: 'LEFT',
      isActive: true,
    });

    expect(mockPrisma.banner.updateMany).toHaveBeenCalledWith({
      where: { deletedAt: null, placement: 'HOME_HERO' },
      data: { sortOrder: { increment: 1 } },
    });
    expect(mockPrisma.banner.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          sortOrder: 1,
          ctaHref: '/vi/he-sinh-thai',
          secondaryCtaHref: 'https://example.com',
        }),
      })
    );
    expect(created.sortOrder).toBe(1);
    expect(mockContentEvents.notify).toHaveBeenCalledWith('banners');
  });

  it('rejects unsafe javascript: or data: hrefs in CreateBannerRequestSchema', () => {
    const jsResult = CreateBannerRequestSchema.safeParse({
      imageUrlVi: 'https://res.cloudinary.com/demo/image/upload/v1/banner.webp',
      titleVi: 'Test',
      titleEn: 'Test',
      ctaHref: 'javascript:alert(1)',
    });
    expect(jsResult.success).toBe(false);

    const protocolRelative = CreateBannerRequestSchema.safeParse({
      imageUrlVi: 'https://res.cloudinary.com/demo/image/upload/v1/banner.webp',
      titleVi: 'Test',
      titleEn: 'Test',
      secondaryCtaHref: '//evil.example.com',
    });
    expect(protocolRelative.success).toBe(false);

    const dataUri = CreateBannerRequestSchema.safeParse({
      imageUrlVi: 'https://res.cloudinary.com/demo/image/upload/v1/banner.webp',
      titleVi: 'Test',
      titleEn: 'Test',
      ctaHref: 'data:text/html,<script>alert(1)</script>',
    });
    expect(dataUri.success).toBe(false);
  });

  it('rejects update when endAt <= startAt against existing record', async () => {
    mockPrisma.banner.findFirst.mockResolvedValue({
      id: bannerId,
      startAt: new Date('2026-12-20T10:00:00Z'),
      endAt: null,
    });

    await expect(
      service.updateById(bannerId, {
        endAt: new Date('2026-12-20T09:00:00Z'),
      })
    ).rejects.toThrow(BadRequestException);
    expect(mockContentEvents.notify).not.toHaveBeenCalled();
  });

  it('soft-deletes banner by setting deletedAt and notifies SSE banners', async () => {
    mockPrisma.banner.findFirst.mockResolvedValue({ id: bannerId });
    mockPrisma.banner.update.mockResolvedValue({ id: bannerId, deletedAt: new Date() });

    const res = await service.removeById(bannerId);

    expect(res).toEqual({ message: 'Banner soft-deleted successfully' });
    expect(mockPrisma.banner.update).toHaveBeenCalledWith({
      where: { id: bannerId },
      data: { deletedAt: expect.any(Date) },
    });
    expect(mockContentEvents.notify).toHaveBeenCalledWith('banners');
  });

  it('throws NotFoundException when soft-deleting missing banner', async () => {
    mockPrisma.banner.findFirst.mockResolvedValue(null);
    await expect(service.removeById(bannerId)).rejects.toThrow(NotFoundException);
  });
});
