import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import {
  AboutCoreValueItemSchema,
  AboutFutureItemSchema,
  type AboutPage,
  AboutStatItemSchema,
  type AuthUser,
  DEFAULT_ABOUT_PAGE,
  type UpdateAboutPageRequest,
} from '@hungphu/shared';
import { ContentEventsService } from '../common/content-events.service';
import type { AboutPage as PrismaAboutPage, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const DEFAULT_ABOUT_ID = 'default';

const StatsArraySchema = z.array(AboutStatItemSchema).min(1).max(4);
const CoreValuesArraySchema = z.array(AboutCoreValueItemSchema).min(1).max(6);
const FuturePlansArraySchema = z.array(AboutFutureItemSchema).max(4);

function parseJsonArray<T>(
  raw: unknown,
  schema: { safeParse: (value: unknown) => { success: true; data: T[] } | { success: false } },
  fallback: T[]
): T[] {
  const parsed = schema.safeParse(raw);
  return parsed.success ? parsed.data : fallback;
}

function toAboutPage(row: PrismaAboutPage): AboutPage {
  return {
    id: row.id,
    heroImageUrl: row.heroImageUrl,
    heroTitleVi: row.heroTitleVi,
    heroTitleEn: row.heroTitleEn,
    heroSubtitleVi: row.heroSubtitleVi,
    heroSubtitleEn: row.heroSubtitleEn,
    storyTitleVi: row.storyTitleVi,
    storyTitleEn: row.storyTitleEn,
    storyContentVi: row.storyContentVi,
    storyContentEn: row.storyContentEn,
    storyImageUrl: row.storyImageUrl,
    stats: parseJsonArray(row.stats, StatsArraySchema, DEFAULT_ABOUT_PAGE.stats),
    visionTitleVi: row.visionTitleVi,
    visionTitleEn: row.visionTitleEn,
    visionBodyVi: row.visionBodyVi,
    visionBodyEn: row.visionBodyEn,
    missionTitleVi: row.missionTitleVi,
    missionTitleEn: row.missionTitleEn,
    missionBodyVi: row.missionBodyVi,
    missionBodyEn: row.missionBodyEn,
    coreValues: parseJsonArray(
      row.coreValues,
      CoreValuesArraySchema,
      DEFAULT_ABOUT_PAGE.coreValues
    ),
    futurePlans: parseJsonArray(
      row.futurePlans,
      FuturePlansArraySchema,
      DEFAULT_ABOUT_PAGE.futurePlans
    ),
    updatedById: row.updatedById,
    updatedAt: row.updatedAt.toISOString(),
  };
}

@Injectable()
export class AboutService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contentEvents: ContentEventsService
  ) {}

  async getPublic(): Promise<AboutPage> {
    const row = await this.prisma.aboutPage.findUnique({
      where: { id: DEFAULT_ABOUT_ID },
    });

    if (!row) {
      return DEFAULT_ABOUT_PAGE;
    }

    return toAboutPage(row);
  }

  async update(input: UpdateAboutPageRequest, actor: AuthUser): Promise<AboutPage> {
    const payload = {
      heroImageUrl: input.heroImageUrl.trim(),
      heroTitleVi: input.heroTitleVi.trim(),
      heroTitleEn: input.heroTitleEn.trim(),
      heroSubtitleVi: input.heroSubtitleVi.trim(),
      heroSubtitleEn: input.heroSubtitleEn.trim(),
      storyTitleVi: input.storyTitleVi.trim(),
      storyTitleEn: input.storyTitleEn.trim(),
      storyContentVi: input.storyContentVi.trim(),
      storyContentEn: input.storyContentEn.trim(),
      storyImageUrl: input.storyImageUrl.trim(),
      stats: input.stats as unknown as Prisma.InputJsonValue,
      visionTitleVi: input.visionTitleVi.trim(),
      visionTitleEn: input.visionTitleEn.trim(),
      visionBodyVi: input.visionBodyVi.trim(),
      visionBodyEn: input.visionBodyEn.trim(),
      missionTitleVi: input.missionTitleVi.trim(),
      missionTitleEn: input.missionTitleEn.trim(),
      missionBodyVi: input.missionBodyVi.trim(),
      missionBodyEn: input.missionBodyEn.trim(),
      coreValues: input.coreValues as unknown as Prisma.InputJsonValue,
      futurePlans: input.futurePlans as unknown as Prisma.InputJsonValue,
      updatedById: actor.id,
    };

    const saved = await this.prisma.aboutPage.upsert({
      where: { id: DEFAULT_ABOUT_ID },
      create: {
        id: DEFAULT_ABOUT_ID,
        ...payload,
      },
      update: payload,
    });

    this.contentEvents.notify('about');
    return toAboutPage(saved);
  }
}
