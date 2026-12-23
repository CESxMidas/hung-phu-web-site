import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { type AuthUser, UpdateBrandRequestSchema } from '@hungphu/shared';
import type { ContentEventsService } from '../common/content-events.service';
import type { PrismaService } from '../prisma/prisma.service';
import { BrandsService } from './brands.service';

describe('BrandsService', () => {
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
    permissions: ['MANAGE_BRANDS'],
    isActive: true,
    profileCompleted: true,
  };

  const otherEditorId = '00000000-0000-4000-8000-000000000003';

  const txBrand = {
    updateMany: jest.fn(),
    create: jest.fn(),
  };

  const mockContentEvents = {
    notify: jest.fn(),
  } as unknown as ContentEventsService;

  const mockPrisma = {
    brand: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
    },
    $transaction: jest.fn((arg: unknown) => {
      if (typeof arg === 'function') {
        return (arg as (tx: { brand: typeof txBrand }) => Promise<unknown>)({ brand: txBrand });
      }
      return Promise.all(arg as unknown[]);
    }),
  } as unknown as PrismaService;

  let service: BrandsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new BrandsService(mockPrisma, mockContentEvents);
  });

  it('findPublicAll filters by status: PUBLISHED, isActive: true, deletedAt: null and scheduledAt <= now', async () => {
    (mockPrisma.brand.findMany as jest.Mock).mockResolvedValue([]);

    await service.findPublicAll();

    expect(mockPrisma.brand.findMany).toHaveBeenCalledWith({
      where: {
        status: 'PUBLISHED',
        isActive: true,
        deletedAt: null,
        OR: [{ scheduledAt: null }, { scheduledAt: { lte: expect.any(Date) } }],
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  });

  it('findPublicBySlug filters out unpublished, inactive, soft-deleted or future-scheduled brands', async () => {
    (mockPrisma.brand.findFirst as jest.Mock).mockResolvedValue(null);

    await expect(service.findPublicBySlug('future-eco')).rejects.toThrow(NotFoundException);
    expect(mockPrisma.brand.findFirst).toHaveBeenCalledWith({
      where: {
        slug: 'future-eco',
        status: 'PUBLISHED',
        isActive: true,
        deletedAt: null,
        OR: [{ scheduledAt: null }, { scheduledAt: { lte: expect.any(Date) } }],
      },
    });
  });

  it('findAllAdmin excludes soft-deleted brands and attaches isPubliclyVisible', async () => {
    (mockPrisma.brand.findMany as jest.Mock).mockResolvedValue([
      { id: 'b1', status: 'PUBLISHED', isActive: true, deletedAt: null, scheduledAt: null },
      { id: 'b2', status: 'DRAFT', isActive: true, deletedAt: null, scheduledAt: null },
    ]);

    const res = await service.findAllAdmin();

    expect(mockPrisma.brand.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { deletedAt: null },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      })
    );
    expect(res[0]?.isPubliclyVisible).toBe(true);
    expect(res[1]?.isPubliclyVisible).toBe(false);
  });

  it('create checks collision across all rows and retries on P2002', async () => {
    (mockPrisma.brand.findUnique as jest.Mock)
      .mockResolvedValueOnce({ id: 'soft-deleted-id' })
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    txBrand.updateMany.mockResolvedValue({ count: 4 });
    txBrand.create
      .mockRejectedValueOnce({ code: 'P2002' })
      .mockResolvedValueOnce({
        id: 'new-id',
        slug: 'lomora-coffee-3',
        status: 'PUBLISHED',
        isActive: true,
        deletedAt: null,
        scheduledAt: null,
        sortOrder: 1,
      });

    const created = await service.create(
      {
        slug: 'lomora-coffee',
        nameVi: 'Cà phê Lomora',
        nameEn: 'Lomora Coffee',
        descriptionVi: 'Mô tả',
        descriptionEn: 'Desc',
        galleryUrls: [],
        isActive: true,
        status: 'PUBLISHED',
        scheduledAt: null,
      },
      adminActor
    );

    expect(mockPrisma.brand.findUnique).toHaveBeenNthCalledWith(1, {
      where: { slug: 'lomora-coffee' },
      select: { id: true },
    });
    expect(txBrand.create).toHaveBeenCalledTimes(2);
    expect(created.slug).toBe('lomora-coffee-3');
    expect(mockContentEvents.notify).toHaveBeenCalledWith('brands');
  });

  it('rejects EDITOR attempting to create PUBLISHED brand or edit live PUBLISHED brand', async () => {
    await expect(
      service.create(
        {
          slug: 'eco-editor',
          nameVi: 'Eco Editor',
          nameEn: 'Eco Editor',
          descriptionVi: 'Mô tả',
          descriptionEn: 'Desc',
          galleryUrls: [],
          isActive: true,
          status: 'PUBLISHED',
          scheduledAt: null,
        },
        editorActor
      )
    ).rejects.toThrow(ForbiddenException);

    (mockPrisma.brand.findFirst as jest.Mock).mockResolvedValueOnce({
      id: 'b-pub',
      status: 'PUBLISHED',
      isActive: true,
      scheduledAt: null,
      createdById: editorActor.id,
    });

    await expect(
      service.updateById('b-pub', { nameVi: 'Đổi tên' }, editorActor)
    ).rejects.toThrow(ForbiddenException);
  });

  it('allows EDITOR to submitReview with future schedule and throws 409 if review expired on ADMIN review', async () => {
    const future = new Date(Date.now() + 2 * 3600_000);
    (mockPrisma.brand.findFirst as jest.Mock).mockResolvedValueOnce({
      id: 'b-draft',
      status: 'DRAFT',
      scheduledAt: null,
      createdById: editorActor.id,
    });
    (mockPrisma.brand.update as jest.Mock).mockResolvedValueOnce({
      id: 'b-draft',
      status: 'PENDING_REVIEW',
      isActive: true,
      scheduledAt: future,
      deletedAt: null,
    });

    const submitted = await service.submitReview(
      'b-draft',
      { scheduledAt: future.toISOString() },
      editorActor
    );
    expect(submitted.status).toBe('PENDING_REVIEW');

    // Simulate ADMIN reviewing after proposed schedule already passed
    const past = new Date(Date.now() - 60_000);
    (mockPrisma.brand.findFirst as jest.Mock).mockResolvedValueOnce({
      id: 'b-draft',
      status: 'PENDING_REVIEW',
      reviewExpiresAt: past,
      scheduledAt: past,
    });
    (mockPrisma.brand.updateMany as jest.Mock).mockResolvedValueOnce({ count: 1 });

    await expect(
      service.reviewById('b-draft', { action: 'PUBLISH_NOW' }, adminActor)
    ).rejects.toThrow(ConflictException);
    expect(mockPrisma.brand.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'DRAFT' }),
      })
    );
  });

  it('UpdateBrandRequestSchema strict mode rejects slug field', () => {
    const parsed = UpdateBrandRequestSchema.safeParse({
      nameVi: 'Tên mới',
      slug: 'changed-slug',
    });
    expect(parsed.success).toBe(false);
  });

  it('updateById throws NotFoundException when brand is missing or soft-deleted', async () => {
    (mockPrisma.brand.findFirst as jest.Mock).mockResolvedValue(null);

    await expect(
      service.updateById('00000000-0000-4000-8000-000000000001', { nameVi: 'Mới' }, adminActor)
    ).rejects.toThrow(NotFoundException);
    expect(mockPrisma.brand.update).not.toHaveBeenCalled();
  });

  it('toggleVisibilityById lets ADMIN hide/show and forbids EDITOR', async () => {
    const id = '00000000-0000-4000-8000-000000000001';
    await expect(
      service.toggleVisibilityById(id, { isActive: false }, editorActor)
    ).rejects.toThrow(ForbiddenException);

    (mockPrisma.brand.findFirst as jest.Mock).mockResolvedValueOnce({ id });
    (mockPrisma.brand.update as jest.Mock).mockResolvedValueOnce({
      id,
      status: 'PUBLISHED',
      isActive: false,
      deletedAt: null,
      scheduledAt: null,
    });

    const hidden = await service.toggleVisibilityById(id, { isActive: false }, adminActor);
    expect(hidden.isActive).toBe(false);
    expect(hidden.isPubliclyVisible).toBe(false);
  });

  it('removeById enforces ownership & non-published rule for EDITOR and allows ADMIN', async () => {
    const id = '00000000-0000-4000-8000-000000000001';
    (mockPrisma.brand.findFirst as jest.Mock).mockResolvedValueOnce({
      id,
      status: 'DRAFT',
      createdById: otherEditorId,
    });
    await expect(service.removeById(id, editorActor)).rejects.toThrow(ForbiddenException);

    (mockPrisma.brand.findFirst as jest.Mock).mockResolvedValueOnce({
      id,
      status: 'PUBLISHED',
      createdById: editorActor.id,
    });
    await expect(service.removeById(id, editorActor)).rejects.toThrow(ForbiddenException);

    (mockPrisma.brand.findFirst as jest.Mock).mockResolvedValueOnce({
      id,
      status: 'PUBLISHED',
      createdById: otherEditorId,
    });
    (mockPrisma.brand.update as jest.Mock).mockResolvedValueOnce({ id, deletedAt: new Date() });

    await expect(service.removeById(id, adminActor)).resolves.toEqual({
      message: 'Brand soft-deleted successfully',
    });
    expect(mockPrisma.brand.delete).not.toHaveBeenCalled();
  });

  it('create and updateById normalize empty contact strings to null and save per-brand contact fields', async () => {
    (mockPrisma.brand.findUnique as jest.Mock).mockResolvedValue(null);
    txBrand.updateMany.mockResolvedValue({ count: 1 });
    txBrand.create.mockResolvedValue({
      id: 'b-contact-1',
      slug: 'lomora-coffee',
      phone: '0823 689 369',
      openingHoursVi: '08:00 – 22:00 hằng ngày',
      openingHoursEn: '08:00 – 22:00 daily',
      addressVi: 'Khu đô thị Hưng Phú',
      addressEn: null,
      status: 'DRAFT',
      isActive: true,
      deletedAt: null,
      scheduledAt: null,
      sortOrder: 1,
    });

    await service.create(
      {
        slug: 'lomora-coffee',
        nameVi: 'Cà phê Lomora',
        nameEn: 'Lomora Coffee',
        descriptionVi: 'Mô tả',
        descriptionEn: 'Desc',
        galleryUrls: [],
        phone: '  0823 689 369  ',
        openingHoursVi: '08:00 – 22:00 hằng ngày',
        openingHoursEn: '08:00 – 22:00 daily',
        addressVi: 'Khu đô thị Hưng Phú',
        addressEn: '   ',
        isActive: true,
        status: 'DRAFT',
        scheduledAt: null,
      },
      adminActor
    );

    expect(txBrand.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          phone: '0823 689 369',
          openingHoursVi: '08:00 – 22:00 hằng ngày',
          openingHoursEn: '08:00 – 22:00 daily',
          addressVi: 'Khu đô thị Hưng Phú',
          addressEn: null,
        }),
      })
    );

    const id = '00000000-0000-4000-8000-000000000002';
    (mockPrisma.brand.findFirst as jest.Mock).mockResolvedValue({
      id,
      status: 'PUBLISHED',
      isActive: true,
      scheduledAt: null,
      reviewExpiresAt: null,
      createdById: adminActor.id,
    });
    (mockPrisma.brand.update as jest.Mock).mockResolvedValue({
      id,
      status: 'PUBLISHED',
      isActive: true,
      deletedAt: null,
      scheduledAt: null,
      phone: '0332 242 484',
    });

    await service.updateById(
      id,
      {
        phone: '0332 242 484',
        openingHoursVi: '',
        addressVi: 'Tầng trệt Hưng Phú Mall',
      },
      adminActor
    );

    expect(mockPrisma.brand.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id },
        data: expect.objectContaining({
          phone: '0332 242 484',
          openingHoursVi: null,
          addressVi: 'Tầng trệt Hưng Phú Mall',
        }),
      })
    );
  });
});
