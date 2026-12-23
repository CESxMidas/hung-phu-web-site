import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { type AuthUser, CreateBannerRequestSchema } from '@hungphu/shared';
import type { ContentEventsService } from '../common/content-events.service';
import type { PrismaService } from '../prisma/prisma.service';
import { BannersService } from './banners.service';

describe('BannersService & Schema validation', () => {
  const bannerId = '00000000-0000-4000-8000-000000000101';

  const adminActor: AuthUser = {
    id: '00000000-0000-4000-8000-000000000001',
    slug: 'admin',
    email: 'admin@hungphu.vn',
    fullName: 'Admin',
    role: 'ADMIN',
    permissions: [],
    isActive: true,
    profileCompleted: true,
  };

  const editorActor: AuthUser = {
    id: '00000000-0000-4000-8000-000000000002',
    slug: 'editor',
    email: 'editor@hungphu.vn',
    fullName: 'Editor',
    role: 'EDITOR',
    permissions: ['MANAGE_BANNERS'],
    isActive: true,
    profileCompleted: true,
  };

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

  it('findPublicAll filters PUBLISHED, active, non-deleted, and within startAt/endAt window', async () => {
    mockPrisma.banner.findMany.mockResolvedValue([]);

    await service.findPublicAll('HOME_HERO');

    expect(mockPrisma.banner.findMany).toHaveBeenCalledWith({
      where: {
        placement: 'HOME_HERO',
        deletedAt: null,
        status: 'PUBLISHED',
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
      status: 'PUBLISHED',
      isActive: true,
      deletedAt: null,
      startAt: null,
      endAt: null,
      titleVi: 'Banner mới',
      titleEn: 'New Banner',
    });

    const created = await service.create(
      {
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
        status: 'PUBLISHED',
      },
      adminActor
    );

    expect(mockPrisma.banner.updateMany).toHaveBeenCalledWith({
      where: { deletedAt: null, placement: 'HOME_HERO' },
      data: { sortOrder: { increment: 1 } },
    });
    expect(created.sortOrder).toBe(1);
    expect(created.isPubliclyVisible).toBe(true);
    expect(mockContentEvents.notify).toHaveBeenCalledWith('banners');
  });

  it('rejects EDITOR attempting to publish banner or edit live PUBLISHED banner', async () => {
    await expect(
      service.create(
        {
          placement: 'HOME_HERO',
          displayMode: 'IMAGE_ONLY',
          imageUrlVi: 'https://res.cloudinary.com/demo/image/upload/v1/banner.webp',
          titleVi: 'Banner Editor',
          titleEn: 'Editor Banner',
          openInNewTab: false,
          textAlign: 'LEFT',
          isActive: true,
          status: 'PUBLISHED',
        },
        editorActor
      )
    ).rejects.toThrow(ForbiddenException);

    mockPrisma.banner.findFirst.mockResolvedValueOnce({
      id: bannerId,
      status: 'PUBLISHED',
      startAt: null,
      endAt: null,
      createdById: editorActor.id,
    });
    await expect(
      service.updateById(bannerId, { titleVi: 'Sửa banner live' }, editorActor)
    ).rejects.toThrow(ForbiddenException);
  });

  it('reviewById throws 409 Conflict when PENDING_REVIEW banner has expired', async () => {
    const past = new Date(Date.now() - 60_000);
    mockPrisma.banner.findFirst.mockResolvedValueOnce({
      id: bannerId,
      status: 'PENDING_REVIEW',
      reviewExpiresAt: past,
      startAt: past,
      endAt: null,
    });
    mockPrisma.banner.updateMany.mockResolvedValueOnce({ count: 1 });

    await expect(
      service.reviewById(bannerId, { action: 'PUBLISH_NOW' }, adminActor)
    ).rejects.toThrow(ConflictException);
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
      status: 'DRAFT',
      startAt: new Date('2026-12-20T10:00:00Z'),
      endAt: null,
      createdById: adminActor.id,
    });

    await expect(
      service.updateById(
        bannerId,
        {
          endAt: new Date('2026-12-20T09:00:00Z'),
        },
        adminActor
      )
    ).rejects.toThrow(BadRequestException);
    expect(mockContentEvents.notify).not.toHaveBeenCalled();
  });

  it('soft-deletes banner by setting deletedAt and notifies SSE banners', async () => {
    mockPrisma.banner.findFirst.mockResolvedValue({
      id: bannerId,
      status: 'DRAFT',
      createdById: editorActor.id,
    });
    mockPrisma.banner.update.mockResolvedValue({ id: bannerId, deletedAt: new Date() });

    const res = await service.removeById(bannerId, editorActor);

    expect(res).toEqual({ message: 'Banner soft-deleted successfully' });
    expect(mockPrisma.banner.update).toHaveBeenCalledWith({
      where: { id: bannerId },
      data: { deletedAt: expect.any(Date), updatedById: editorActor.id },
    });
    expect(mockContentEvents.notify).toHaveBeenCalledWith('banners');
  });

  it('throws NotFoundException when soft-deleting missing banner', async () => {
    mockPrisma.banner.findFirst.mockResolvedValue(null);
    await expect(service.removeById(bannerId, adminActor)).rejects.toThrow(NotFoundException);
  });
});
