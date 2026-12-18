import { BadRequestException } from '@nestjs/common';
import {
  type AuthUser,
  DEFAULT_ABOUT_PAGE,
  UpdateAboutPageRequestSchema,
} from '@hungphu/shared';
import type { ContentEventsService } from '../common/content-events.service';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { PrismaService } from '../prisma/prisma.service';
import { AboutService } from './about.service';

describe('AboutService & DTO validation', () => {
  const mockPrisma = {
    aboutPage: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
  } as unknown as PrismaService;

  const mockContentEvents = {
    notify: jest.fn(),
  } as unknown as ContentEventsService;

  const editorActor: AuthUser = {
    id: '00000000-0000-4000-8000-000000000002',
    slug: 'editor-hung-phu',
    email: 'editor@hungphu.vn',
    fullName: 'Editor Hung Phu',
    role: 'EDITOR',
    permissions: [],
    isActive: true,
    profileCompleted: true,
  };

  let service: AboutService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AboutService(mockPrisma, mockContentEvents);
  });

  it('returns DEFAULT_ABOUT_PAGE when no row exists in database', async () => {
    (mockPrisma.aboutPage.findUnique as jest.Mock).mockResolvedValue(null);

    const res = await service.getPublic();

    expect(mockPrisma.aboutPage.findUnique).toHaveBeenCalledWith({
      where: { id: 'default' },
    });
    expect(res).toEqual(DEFAULT_ABOUT_PAGE);
  });

  it('returns database row and falls back safely if JSON array columns are malformed', async () => {
    const now = new Date('2026-12-18T07:00:00Z');
    (mockPrisma.aboutPage.findUnique as jest.Mock).mockResolvedValue({
      ...DEFAULT_ABOUT_PAGE,
      heroTitleVi: 'Giới thiệu Hưng Phú 2027',
      stats: [{ invalid: true }],
      updatedById: editorActor.id,
      updatedAt: now,
    });

    const res = await service.getPublic();

    expect(res.heroTitleVi).toBe('Giới thiệu Hưng Phú 2027');
    expect(res.stats).toEqual(DEFAULT_ABOUT_PAGE.stats);
    expect(res.updatedAt).toBe(now.toISOString());
  });

  const toUpdatePayload = (page: typeof DEFAULT_ABOUT_PAGE) => ({
    heroImageUrl: page.heroImageUrl,
    heroTitleVi: page.heroTitleVi,
    heroTitleEn: page.heroTitleEn,
    heroSubtitleVi: page.heroSubtitleVi,
    heroSubtitleEn: page.heroSubtitleEn,
    storyTitleVi: page.storyTitleVi,
    storyTitleEn: page.storyTitleEn,
    storyContentVi: page.storyContentVi,
    storyContentEn: page.storyContentEn,
    storyImageUrl: page.storyImageUrl,
    stats: page.stats,
    visionTitleVi: page.visionTitleVi,
    visionTitleEn: page.visionTitleEn,
    visionBodyVi: page.visionBodyVi,
    visionBodyEn: page.visionBodyEn,
    missionTitleVi: page.missionTitleVi,
    missionTitleEn: page.missionTitleEn,
    missionBodyVi: page.missionBodyVi,
    missionBodyEn: page.missionBodyEn,
    coreValues: page.coreValues,
    futurePlans: page.futurePlans,
  });

  it('upserts default about row with updatedById and notifies SSE "about"', async () => {
    const now = new Date('2026-12-18T07:10:00Z');
    const payload = toUpdatePayload(DEFAULT_ABOUT_PAGE);
    const savedRow = {
      id: 'default',
      ...payload,
      heroTitleVi: 'Về Công ty TNHH Hưng Phú',
      updatedById: editorActor.id,
      updatedAt: now,
    };
    (mockPrisma.aboutPage.upsert as jest.Mock).mockResolvedValue(savedRow);

    const res = await service.update(
      {
        ...payload,
        heroTitleVi: '  Về Công ty TNHH Hưng Phú  ',
      },
      editorActor
    );

    expect(mockPrisma.aboutPage.upsert).toHaveBeenCalledWith({
      where: { id: 'default' },
      create: expect.objectContaining({
        id: 'default',
        heroTitleVi: 'Về Công ty TNHH Hưng Phú',
        updatedById: editorActor.id,
      }),
      update: expect.objectContaining({
        heroTitleVi: 'Về Công ty TNHH Hưng Phú',
        updatedById: editorActor.id,
      }),
    });
    expect(mockContentEvents.notify).toHaveBeenCalledWith('about');
    expect(res.heroTitleVi).toBe('Về Công ty TNHH Hưng Phú');
    expect(res.updatedById).toBe(editorActor.id);
    expect(res.updatedAt).toBe(now.toISOString());
  });

  it('rejects empty stats array or unknown fields in UpdateAboutPageRequestSchema', () => {
    const pipe = new ZodValidationPipe(UpdateAboutPageRequestSchema);
    const validPayload = toUpdatePayload(DEFAULT_ABOUT_PAGE);

    expect(() =>
      pipe.transform({
        ...validPayload,
        stats: [],
      })
    ).toThrow(BadRequestException);

    expect(() =>
      pipe.transform({
        ...validPayload,
        unknownKey: 'bad',
      })
    ).toThrow(BadRequestException);
  });
});
