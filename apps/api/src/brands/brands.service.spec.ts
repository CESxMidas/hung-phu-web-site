import { ConflictException, NotFoundException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service';
import { BrandsService } from './brands.service';

describe('BrandsService', () => {
  const mockPrisma = {
    brand: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      aggregate: jest.fn(),
    },
    $transaction: jest.fn((ops: unknown[]) => Promise.all(ops)),
  } as unknown as PrismaService;

  let service: BrandsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new BrandsService(mockPrisma);
  });

  it('findPublicAll filters by isActive: true and sorts by sortOrder asc', async () => {
    (mockPrisma.brand.findMany as jest.Mock).mockResolvedValue([]);

    await service.findPublicAll();

    expect(mockPrisma.brand.findMany).toHaveBeenCalledWith({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
  });

  it('findPublicBySlug throws NotFoundException when brand is missing or inactive', async () => {
    (mockPrisma.brand.findFirst as jest.Mock).mockResolvedValue(null);

    await expect(service.findPublicBySlug('unknown-brand')).rejects.toThrow(NotFoundException);
    expect(mockPrisma.brand.findFirst).toHaveBeenCalledWith({
      where: { slug: 'unknown-brand', isActive: true },
    });
  });

  it('create throws ConflictException when slug already exists', async () => {
    (mockPrisma.brand.findUnique as jest.Mock).mockResolvedValue({ id: 'existing-id' });

    await expect(
      service.create({
        slug: 'lomora-coffee',
        nameVi: 'Cà phê Lomora',
        nameEn: 'Lomora Coffee',
        descriptionVi: 'Mô tả',
        descriptionEn: 'Desc',
        isActive: true,
        sortOrder: 0,
      })
    ).rejects.toThrow(ConflictException);
    expect(mockPrisma.brand.create).not.toHaveBeenCalled();
  });

  it('create saves new brand with provided sortOrder', async () => {
    (mockPrisma.brand.findUnique as jest.Mock).mockResolvedValue(null);
    (mockPrisma.brand.create as jest.Mock).mockResolvedValue({ id: 'new-id', sortOrder: 5 });

    const created = await service.create({
      slug: 'du-lich-hung-phu',
      nameVi: 'Du lịch Hưng Phú',
      nameEn: 'Hung Phu Travel',
      descriptionVi: 'Mô tả',
      descriptionEn: 'Desc',
      isActive: true,
      sortOrder: 5,
    });

    expect(created).toEqual({ id: 'new-id', sortOrder: 5 });
    expect(mockPrisma.brand.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          slug: 'du-lich-hung-phu',
          sortOrder: 5,
        }),
      })
    );
  });

  it('updateById throws NotFoundException when brand does not exist', async () => {
    (mockPrisma.brand.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(
      service.updateById('00000000-0000-4000-8000-000000000001', { nameVi: 'Mới' })
    ).rejects.toThrow(NotFoundException);
    expect(mockPrisma.brand.update).not.toHaveBeenCalled();
  });

  it('updateById updates brand when found', async () => {
    const id = '00000000-0000-4000-8000-000000000001';
    const updated = { id, slug: 'lomora-coffee', nameVi: 'Cà phê Lomora Mới' };
    (mockPrisma.brand.findUnique as jest.Mock).mockResolvedValue({ id });
    (mockPrisma.brand.update as jest.Mock).mockResolvedValue(updated);

    await expect(service.updateById(id, { nameVi: 'Cà phê Lomora Mới' })).resolves.toEqual(updated);
    expect(mockPrisma.brand.update).toHaveBeenCalledWith({
      where: { id },
      data: { nameVi: 'Cà phê Lomora Mới' },
    });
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
  });
});
