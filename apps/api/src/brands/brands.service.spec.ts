import { NotFoundException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service';
import { BrandsService } from './brands.service';

describe('BrandsService', () => {
  const mockPrisma = {
    brand: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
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
      orderBy: { sortOrder: 'asc' },
    });
  });

  it('findPublicBySlug throws NotFoundException when brand is missing or inactive', async () => {
    (mockPrisma.brand.findFirst as jest.Mock).mockResolvedValue(null);

    await expect(service.findPublicBySlug('unknown-brand')).rejects.toThrow(NotFoundException);
    expect(mockPrisma.brand.findFirst).toHaveBeenCalledWith({
      where: { slug: 'unknown-brand', isActive: true },
    });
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
});
