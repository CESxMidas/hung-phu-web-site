import { Injectable } from '@nestjs/common';
import {
  type AuthUser,
  DEFAULT_SITE_SETTINGS,
  type SiteSettings,
  type UpdateSiteSettingsRequest,
} from '@hungphu/shared';
import { ContentEventsService } from '../common/content-events.service';
import type { SiteSetting } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const DEFAULT_SETTINGS_ID = 'default';

function emptyToNull(val: string | null | undefined): string | null {
  if (!val) {
    return null;
  }
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function toSiteSettings(row: SiteSetting): SiteSettings {
  return {
    id: row.id,
    hotline: row.hotline,
    zalo: row.zalo,
    email: row.email,
    addressVi: row.addressVi,
    addressEn: row.addressEn,
    mapUrl: row.mapUrl,
    workingHoursVi: row.workingHoursVi,
    workingHoursEn: row.workingHoursEn,
    taxCode: emptyToNull(row.taxCode) ?? DEFAULT_SITE_SETTINGS.taxCode,
    businessLicenseVi: row.businessLicenseVi,
    businessLicenseEn: row.businessLicenseEn,
    registeredAddressVi: row.registeredAddressVi,
    registeredAddressEn: row.registeredAddressEn,
    facebookUrl: row.facebookUrl,
    hotelWebsiteUrl: row.hotelWebsiteUrl,
    updatedById: row.updatedById,
    updatedAt: row.updatedAt.toISOString(),
  };
}

@Injectable()
export class SettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contentEvents: ContentEventsService
  ) {}

  async getPublic(): Promise<SiteSettings> {
    const row = await this.prisma.siteSetting.findUnique({
      where: { id: DEFAULT_SETTINGS_ID },
    });

    if (!row) {
      return DEFAULT_SITE_SETTINGS;
    }

    return toSiteSettings(row);
  }

  async update(input: UpdateSiteSettingsRequest, actor: AuthUser): Promise<SiteSettings> {
    const payload = {
      hotline: input.hotline.trim(),
      zalo: input.zalo.trim(),
      email: input.email.trim(),
      addressVi: input.addressVi.trim(),
      addressEn: input.addressEn.trim(),
      mapUrl: emptyToNull(input.mapUrl),
      workingHoursVi: emptyToNull(input.workingHoursVi),
      workingHoursEn: emptyToNull(input.workingHoursEn),
      taxCode: emptyToNull(input.taxCode) ?? DEFAULT_SITE_SETTINGS.taxCode,
      businessLicenseVi: emptyToNull(input.businessLicenseVi),
      businessLicenseEn: emptyToNull(input.businessLicenseEn),
      registeredAddressVi: emptyToNull(input.registeredAddressVi),
      registeredAddressEn: emptyToNull(input.registeredAddressEn),
      facebookUrl: emptyToNull(input.facebookUrl),
      hotelWebsiteUrl: emptyToNull(input.hotelWebsiteUrl),
      updatedById: actor.id,
    };

    const saved = await this.prisma.siteSetting.upsert({
      where: { id: DEFAULT_SETTINGS_ID },
      create: {
        id: DEFAULT_SETTINGS_ID,
        ...payload,
      },
      update: payload,
    });

    this.contentEvents.notify('settings');
    return toSiteSettings(saved);
  }
}
