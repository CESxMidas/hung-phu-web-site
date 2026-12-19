import { NotFoundException } from '@nestjs/common';
import { UpdateBrandRequestSchema } from '@hungphu/shared';
import type { ContentEventsService } from '../common/content-events.service';
import type { PrismaService } from '../prisma/prisma.service';
import { BrandsService } from './brands.service';

describe('BrandsService', () => {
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

  it('findPublicAll filters by isActive: true, deletedAt: null and scheduledAt <= now', async () => {
    (mockPrisma.brand.findMany as jest.Mock).mockResolvedValue([]);

    await service.findPublicAll();

    expect(mockPrisma.brand.findMany).toHaveBeenCalledWith({
      where: {
        isActive: true,
        deletedAt: null,
        OR: [{ scheduledAt: null }, { scheduledAt: { lte: expect.any(Date) } }],
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  });

  it('findPublicBySlug filters out inactive, soft-deleted or future-scheduled brands', async () => {
    (mockPrisma.brand.findFirst as jest.Mock).mockResolvedValue(null);

    await expect(service.findPublicBySlug('future-eco')).rejects.toThrow(NotFoundException);
    expect(mockPrisma.brand.findFirst).toHaveBeenCalledWith({
      where: {
        slug: 'future-eco',
        isActive: true,
        deletedAt: null,
        OR: [{ scheduledAt: null }, { scheduledAt: { lte: expect.any(Date) } }],
      },
    });
  });

  it('findAllAdmin excludes soft-deleted brands (deletedAt: null)', async () => {
    (mockPrisma.brand.findMany as jest.Mock).mockResolvedValue([]);

    await service.findAllAdmin();

    expect(mockPrisma.brand.findMany).toHaveBeenCalledWith({
      where: { deletedAt: null },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  });

  it('create checks collision across all rows (including soft-deleted) and retries on P2002', async () => {
    (mockPrisma.brand.findUnique as jest.Mock)
      .mockResolvedValueOnce({ id: 'soft-deleted-id' })
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    txBrand.updateMany.mockResolvedValue({ count: 4 });
    txBrand.create
      .mockRejectedValueOnce({ code: 'P2002' })
      .mockResolvedValueOnce({ id: 'new-id', slug: 'lomora-coffee-3', sortOrder: 1 });

    const created = await service.create({
      slug: 'lomora-coffee',
      nameVi: 'Cà phê Lomora',
      nameEn: 'Lomora Coffee',
      descriptionVi: 'Mô tả',
      descriptionEn: 'Desc',
      galleryUrls: [],
      isActive: true,
      scheduledAt: null,
    });

    // Kiểm tra trùng slug không lọc deletedAt: null
    expect(mockPrisma.brand.findUnique).toHaveBeenNthCalledWith(1, {
      where: { slug: 'lomora-coffee' },
      select: { id: true },
    });
    expect(txBrand.create).toHaveBeenCalledTimes(2);
    expect(created).toEqual({ id: 'new-id', slug: 'lomora-coffee-3', sortOrder: 1 });
    expect(mockContentEvents.notify).toHaveBeenCalledWith('brands');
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
      service.updateById('00000000-0000-4000-8000-000000000001', { nameVi: 'Mới' })
    ).rejects.toThrow(NotFoundException);
    expect(mockPrisma.brand.update).not.toHaveBeenCalled();
  });

  it('updateById clears scheduledAt when isActive is turned off and saves galleryUrls', async () => {
    const id = '00000000-0000-4000-8000-000000000001';
    const galleryUrls = [
      'https://res.cloudinary.com/demo/image/upload/v1/hungphu/ecosystems/g1.webp',
    ];
    const updated = { id, slug: 'lomora-coffee', isActive: false, scheduledAt: null, galleryUrls };
    (mockPrisma.brand.findFirst as jest.Mock).mockResolvedValue({
      id,
      isActive: true,
    });
    (mockPrisma.brand.update as jest.Mock).mockResolvedValue(updated);

    await expect(service.updateById(id, { isActive: false, galleryUrls })).resolves.toEqual(
      updated
    );
    expect(mockPrisma.brand.update).toHaveBeenCalledWith({
      where: { id },
      data: { isActive: false, scheduledAt: null, galleryUrls },
    });
  });

  it('removeById performs soft-delete by setting deletedAt instead of deleting row', async () => {
    const id = '00000000-0000-4000-8000-000000000001';
    (mockPrisma.brand.findFirst as jest.Mock).mockResolvedValueOnce(null);
    await expect(service.removeById(id)).rejects.toThrow(NotFoundException);

    (mockPrisma.brand.findFirst as jest.Mock).mockResolvedValueOnce({ id });
    (mockPrisma.brand.update as jest.Mock).mockResolvedValueOnce({ id, deletedAt: new Date() });

    await expect(service.removeById(id)).resolves.toEqual({
      message: 'Brand soft-deleted successfully',
    });
    expect(mockPrisma.brand.update).toHaveBeenCalledWith({
      where: { id },
      data: { deletedAt: expect.any(Date) },
    });
    expect(mockPrisma.brand.delete).not.toHaveBeenCalled();
    expect(mockContentEvents.notify).toHaveBeenCalledWith('brands');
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
      sortOrder: 1,
    });

    await service.create({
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
      scheduledAt: null,
    });

    expect(txBrand.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        phone: '0823 689 369',
        openingHoursVi: '08:00 – 22:00 hằng ngày',
        openingHoursEn: '08:00 – 22:00 daily',
        addressVi: 'Khu đô thị Hưng Phú',
        addressEn: null,
      }),
    });

    const id = '00000000-0000-4000-8000-000000000002';
    (mockPrisma.brand.findFirst as jest.Mock).mockResolvedValue({ id, isActive: true });
    (mockPrisma.brand.update as jest.Mock).mockResolvedValue({ id, phone: '0332 242 484' });

    await service.updateById(id, {
      phone: '0332 242 484',
      openingHoursVi: '',
      addressVi: 'Tầng trệt Hưng Phú Mall',
    });

    expect(mockPrisma.brand.update).toHaveBeenCalledWith({
      where: { id },
      data: expect.objectContaining({
        phone: '0332 242 484',
        openingHoursVi: null,
        addressVi: 'Tầng trệt Hưng Phú Mall',
      }),
    });
  });
});
