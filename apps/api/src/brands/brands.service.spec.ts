import { NotFoundException } from '@nestjs/common';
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

  it('findPublicAll filters by isActive: true and scheduledAt <= now, ordered by sortOrder asc, createdAt desc', async () => {
    (mockPrisma.brand.findMany as jest.Mock).mockResolvedValue([]);

    await service.findPublicAll();

    expect(mockPrisma.brand.findMany).toHaveBeenCalledWith({
      where: {
        isActive: true,
        OR: [{ scheduledAt: null }, { scheduledAt: { lte: expect.any(Date) } }],
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  });

  it('findPublicBySlug filters out inactive or future-scheduled brands and throws NotFoundException', async () => {
    (mockPrisma.brand.findFirst as jest.Mock).mockResolvedValue(null);

    await expect(service.findPublicBySlug('future-eco')).rejects.toThrow(NotFoundException);
    expect(mockPrisma.brand.findFirst).toHaveBeenCalledWith({
      where: {
        slug: 'future-eco',
        isActive: true,
        OR: [{ scheduledAt: null }, { scheduledAt: { lte: expect.any(Date) } }],
      },
    });
  });

  it('create shifts existing brands +1, inserts new brand at sortOrder 1, and auto-deduplicates slug', async () => {
    (mockPrisma.brand.findUnique as jest.Mock)
      .mockResolvedValueOnce({ id: 'existing-id' })
      .mockResolvedValueOnce(null);
    txBrand.updateMany.mockResolvedValue({ count: 4 });
    txBrand.create.mockResolvedValue({ id: 'new-id', slug: 'lomora-coffee-2', sortOrder: 1 });

    const galleryUrls = [
      'https://res.cloudinary.com/demo/image/upload/v1/hungphu/ecosystems/a.webp',
      'https://res.cloudinary.com/demo/image/upload/v1/hungphu/ecosystems/b.webp',
    ];
    const created = await service.create({
      slug: 'lomora-coffee',
      nameVi: 'Cà phê Lomora',
      nameEn: 'Lomora Coffee',
      descriptionVi: 'Mô tả',
      descriptionEn: 'Desc',
      galleryUrls,
      isActive: true,
      scheduledAt: null,
    });

    expect(txBrand.updateMany).toHaveBeenCalledWith({
      data: { sortOrder: { increment: 1 } },
    });
    expect(txBrand.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          slug: 'lomora-coffee-2',
          galleryUrls,
          sortOrder: 1,
        }),
      })
    );
    expect(created).toEqual({ id: 'new-id', slug: 'lomora-coffee-2', sortOrder: 1 });
    expect(mockContentEvents.notify).toHaveBeenCalledWith('brands');
  });

  it('updateById throws NotFoundException when brand does not exist', async () => {
    (mockPrisma.brand.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(
      service.updateById('00000000-0000-4000-8000-000000000001', { nameVi: 'Mới' })
    ).rejects.toThrow(NotFoundException);
    expect(mockPrisma.brand.update).not.toHaveBeenCalled();
  });

  it('updateById clears scheduledAt when isActive is turned off', async () => {
    const id = '00000000-0000-4000-8000-000000000001';
    const updated = { id, slug: 'lomora-coffee', isActive: false, scheduledAt: null };
    (mockPrisma.brand.findUnique as jest.Mock).mockResolvedValue({
      id,
      slug: 'lomora-coffee',
      isActive: true,
    });
    (mockPrisma.brand.update as jest.Mock).mockResolvedValue(updated);

    await expect(service.updateById(id, { isActive: false })).resolves.toEqual(updated);
    expect(mockPrisma.brand.update).toHaveBeenCalledWith({
      where: { id },
      data: { isActive: false, scheduledAt: null },
    });
  });

  it('updateById saves galleryUrls and notifies brands channel', async () => {
    const id = '00000000-0000-4000-8000-000000000001';
    const galleryUrls = [
      'https://res.cloudinary.com/demo/image/upload/v1/hungphu/ecosystems/g1.webp',
    ];
    const updated = { id, slug: 'lomora-coffee', galleryUrls };
    (mockPrisma.brand.findUnique as jest.Mock).mockResolvedValue({
      id,
      slug: 'lomora-coffee',
      isActive: true,
    });
    (mockPrisma.brand.update as jest.Mock).mockResolvedValue(updated);

    await expect(service.updateById(id, { galleryUrls })).resolves.toEqual(updated);
    expect(mockPrisma.brand.update).toHaveBeenCalledWith({
      where: { id },
      data: { galleryUrls },
    });
    expect(mockContentEvents.notify).toHaveBeenCalledWith('brands');
  });

  it('reorder updates sortOrder in a transaction', async () => {
    (mockPrisma.brand.update as jest.Mock).mockResolvedValue({});
    (mockPrisma.brand.findMany as jest.Mock).mockResolvedValue([]);

    await service.reorder({
      items: [
        { id: '00000000-0000-4000-8000-000000000001', sortOrder: 1 },
        { id: '00000000-0000-4000-8000-000000000002', sortOrder: 2 },
      ],
    });

    expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
    expect(mockPrisma.brand.update).toHaveBeenCalledTimes(2);
  });

  it('removeById throws NotFoundException when missing and deletes when found', async () => {
    const id = '00000000-0000-4000-8000-000000000001';
    (mockPrisma.brand.findUnique as jest.Mock).mockResolvedValueOnce(null);
    await expect(service.removeById(id)).rejects.toThrow(NotFoundException);

    (mockPrisma.brand.findUnique as jest.Mock).mockResolvedValueOnce({ id });
    (mockPrisma.brand.delete as jest.Mock).mockResolvedValueOnce({ id });
    await expect(service.removeById(id)).resolves.toEqual({
      message: 'Brand deleted permanently',
    });
    expect(mockContentEvents.notify).toHaveBeenCalledWith('brands');
  });
});
