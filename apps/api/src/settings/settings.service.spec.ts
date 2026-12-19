import { BadRequestException } from '@nestjs/common';
import {
  type AuthUser,
  DEFAULT_SITE_SETTINGS,
  UpdateSiteSettingsRequestSchema,
} from '@hungphu/shared';
import type { ContentEventsService } from '../common/content-events.service';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from './settings.service';

describe('SettingsService & DTO validation', () => {
  const mockPrisma = {
    siteSetting: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
  } as unknown as PrismaService;

  const mockContentEvents = {
    notify: jest.fn(),
  } as unknown as ContentEventsService;

  const adminActor: AuthUser = {
    id: '00000000-0000-4000-8000-000000000001',
    slug: 'admin',
    email: 'admin@hungphu.vn',
    fullName: 'Admin Hung Phu',
    role: 'ADMIN',
    permissions: [],
    isActive: true,
    profileCompleted: true,
  };

  let service: SettingsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new SettingsService(mockPrisma, mockContentEvents);
  });

  it('returns DEFAULT_SITE_SETTINGS when no row exists in database', async () => {
    (mockPrisma.siteSetting.findUnique as jest.Mock).mockResolvedValue(null);

    const res = await service.getPublic();

    expect(mockPrisma.siteSetting.findUnique).toHaveBeenCalledWith({
      where: { id: 'default' },
    });
    expect(res).toEqual(DEFAULT_SITE_SETTINGS);
  });

  it('upserts default settings row with updatedById and notifies SSE "settings"', async () => {
    const now = new Date('2026-12-17T03:00:00Z');
    (mockPrisma.siteSetting.upsert as jest.Mock).mockResolvedValue({
      id: 'default',
      hotline: '0275 3888 999',
      zalo: '0901 234 567',
      email: 'info@hungphu.vn',
      addressVi: 'Khu đô thị Hưng Phú, TP. Bến Tre',
      addressEn: 'Hung Phu Urban Area, Ben Tre City',
      mapUrl: 'https://maps.google.com/?q=hungphu',
      workingHoursVi: '08:00 – 17:00 (Thứ 2 – Thứ 7)',
      workingHoursEn: '08:00 – 17:00 (Mon – Sat)',
      taxCode: '1301037083',
      businessLicenseVi: 'Giấy CNĐKDN số 1301037083, cấp ngày 05/09/2017',
      businessLicenseEn: 'Business Registration No. 1301037083, issued 05/09/2017',
      registeredAddressVi: 'Khu đô thị Hưng Phú, phường Phú Tân',
      registeredAddressEn: null,
      facebookUrl: null,
      hotelWebsiteUrl: 'https://hotel.hungphu.vn',
      updatedById: adminActor.id,
      updatedAt: now,
    });

    const res = await service.update(
      {
        hotline: '0275 3888 999',
        zalo: '0901 234 567',
        email: 'info@hungphu.vn',
        addressVi: 'Khu đô thị Hưng Phú, TP. Bến Tre',
        addressEn: 'Hung Phu Urban Area, Ben Tre City',
        mapUrl: 'https://maps.google.com/?q=hungphu',
        workingHoursVi: '08:00 – 17:00 (Thứ 2 – Thứ 7)',
        workingHoursEn: '08:00 – 17:00 (Mon – Sat)',
        taxCode: '1301037083',
        businessLicenseVi: 'Giấy CNĐKDN số 1301037083, cấp ngày 05/09/2017',
        businessLicenseEn: 'Business Registration No. 1301037083, issued 05/09/2017',
        registeredAddressVi: 'Khu đô thị Hưng Phú, phường Phú Tân',
        registeredAddressEn: '   ',
        facebookUrl: '',
        hotelWebsiteUrl: 'https://hotel.hungphu.vn',
      },
      adminActor
    );

    expect(mockPrisma.siteSetting.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'default' },
        create: expect.objectContaining({
          id: 'default',
          hotline: '0275 3888 999',
          taxCode: '1301037083',
          businessLicenseVi: 'Giấy CNĐKDN số 1301037083, cấp ngày 05/09/2017',
          registeredAddressVi: 'Khu đô thị Hưng Phú, phường Phú Tân',
          registeredAddressEn: null,
          facebookUrl: null,
          updatedById: adminActor.id,
        }),
        update: expect.objectContaining({
          hotline: '0275 3888 999',
          taxCode: '1301037083',
          registeredAddressEn: null,
          facebookUrl: null,
          updatedById: adminActor.id,
        }),
      })
    );
    expect(mockContentEvents.notify).toHaveBeenCalledWith('settings');
    expect(res.taxCode).toBe('1301037083');
    expect(res.businessLicenseVi).toBe('Giấy CNĐKDN số 1301037083, cấp ngày 05/09/2017');
    expect(res.registeredAddressEn).toBeNull();
    expect(res.updatedAt).toBe(now.toISOString());
  });

  it('rejects unknown extra fields via Zod .strict() with 400 BadRequestException', () => {
    const pipe = new ZodValidationPipe(UpdateSiteSettingsRequestSchema);

    expect(() =>
      pipe.transform({
        hotline: '0275 3888 999',
        zalo: '0901 234 567',
        email: '',
        addressVi: 'Khu đô thị Hưng Phú, TP. Bến Tre',
        addressEn: 'Hung Phu Urban Area, Ben Tre City',
        unknownField: 'should-fail',
      })
    ).toThrow(BadRequestException);
  });
});
