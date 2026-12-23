import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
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
      update: jest.fn(),
    },
  } as unknown as PrismaService;

  const mockContentEvents = {
    notify: jest.fn(),
  } as unknown as ContentEventsService;

  const adminActor: AuthUser = {
    id: '00000000-0000-4000-8000-000000000001',
    slug: 'admin-hung-phu',
    email: 'admin@hungphu.vn',
    fullName: 'Admin Hung Phu',
    role: 'ADMIN',
    permissions: [],
    isActive: true,
    profileCompleted: true,
  };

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

  it('returns DEFAULT_ABOUT_PAGE when no row exists in database', async () => {
    (mockPrisma.aboutPage.findUnique as jest.Mock).mockResolvedValue(null);

    const res = await service.getPublic();

    expect(mockPrisma.aboutPage.findUnique).toHaveBeenCalledWith({
      where: { id: 'default' },
    });
    expect(res).toEqual(DEFAULT_ABOUT_PAGE);
  });

  it('returns live row without exposing pendingDraft in getPublic and falls back safely on malformed arrays', async () => {
    const now = new Date('2026-12-18T07:00:00Z');
    (mockPrisma.aboutPage.findUnique as jest.Mock).mockResolvedValue({
      ...DEFAULT_ABOUT_PAGE,
      heroTitleVi: 'Giới thiệu Hưng Phú 2027',
      stats: [{ invalid: true }],
      pendingDraft: { heroTitleVi: 'Bản nháp bí mật' },
      draftStatus: 'DRAFT',
      updatedById: adminActor.id,
      updatedAt: now,
    });

    const res = await service.getPublic();

    expect(res.heroTitleVi).toBe('Giới thiệu Hưng Phú 2027');
    expect(res.stats).toEqual(DEFAULT_ABOUT_PAGE.stats);
    expect(res.pendingDraft).toBeNull();
    expect(res.updatedAt).toBe(now.toISOString());
  });

  it('ADMIN update saves live columns directly and notifies SSE "about"', async () => {
    const now = new Date('2026-12-18T07:10:00Z');
    const payload = toUpdatePayload(DEFAULT_ABOUT_PAGE);
    const savedRow = {
      id: 'default',
      ...payload,
      heroTitleVi: 'Về Công ty TNHH Hưng Phú',
      updatedById: adminActor.id,
      updatedAt: now,
      pendingDraft: null,
      draftStatus: null,
      draftScheduledAt: null,
      draftSubmittedAt: null,
      draftReviewExpiresAt: null,
      draftRejectionReason: null,
      draftAutoReturnedReason: null,
      draftUpdatedById: null,
      draftApprovedToApplyAt: null,
      draftUpdatedBy: null,
    };
    (mockPrisma.aboutPage.upsert as jest.Mock).mockResolvedValue(savedRow);

    const res = await service.update(
      {
        ...payload,
        heroTitleVi: '  Về Công ty TNHH Hưng Phú  ',
      },
      adminActor
    );

    expect(mockPrisma.aboutPage.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'default' },
        update: expect.objectContaining({
          heroTitleVi: 'Về Công ty TNHH Hưng Phú',
          updatedById: adminActor.id,
        }),
      })
    );
    expect(mockContentEvents.notify).toHaveBeenCalledWith('about');
    expect(res.heroTitleVi).toBe('Về Công ty TNHH Hưng Phú');
  });

  it('EDITOR update stores changes inside pendingDraft without mutating live content, then submits & ADMIN reviews', async () => {
    const now = new Date('2026-12-23T08:00:00Z');
    const future = new Date(Date.now() + 2 * 3600_000);
    const payload = toUpdatePayload(DEFAULT_ABOUT_PAGE);
    const draftPayload = { ...payload, heroTitleVi: 'Nháp mới từ Editor' };

    (mockPrisma.aboutPage.upsert as jest.Mock).mockResolvedValueOnce({
      id: 'default',
      ...payload,
      pendingDraft: draftPayload,
      draftStatus: 'DRAFT',
      draftScheduledAt: null,
      draftSubmittedAt: null,
      draftReviewExpiresAt: null,
      draftRejectionReason: null,
      draftAutoReturnedReason: null,
      draftUpdatedById: editorActor.id,
      draftApprovedToApplyAt: null,
      updatedById: adminActor.id,
      updatedAt: now,
      draftUpdatedBy: { id: editorActor.id, fullName: editorActor.fullName, slug: editorActor.slug },
    });

    const draftSaved = await service.update(draftPayload, editorActor);
    expect(draftSaved.heroTitleVi).toBe(DEFAULT_ABOUT_PAGE.heroTitleVi);
    expect(draftSaved.pendingDraft?.heroTitleVi).toBe('Nháp mới từ Editor');
    expect(draftSaved.draftStatus).toBe('DRAFT');

    (mockPrisma.aboutPage.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'default',
      ...payload,
      pendingDraft: draftPayload,
      draftStatus: 'DRAFT',
      draftScheduledAt: null,
      draftUpdatedById: editorActor.id,
      updatedAt: now,
    });
    (mockPrisma.aboutPage.update as jest.Mock).mockResolvedValueOnce({
      id: 'default',
      ...payload,
      pendingDraft: draftPayload,
      draftStatus: 'PENDING_REVIEW',
      draftScheduledAt: future,
      draftSubmittedAt: now,
      draftReviewExpiresAt: future,
      draftRejectionReason: null,
      draftAutoReturnedReason: null,
      draftUpdatedById: editorActor.id,
      draftApprovedToApplyAt: null,
      updatedById: adminActor.id,
      updatedAt: now,
    });

    const submitted = await service.submitReview(
      { scheduledAt: future.toISOString() },
      editorActor
    );
    expect(submitted.draftStatus).toBe('PENDING_REVIEW');

    // Non-admin review is forbidden
    await expect(service.review({ action: 'PUBLISH_NOW' }, editorActor)).rejects.toThrow(
      ForbiddenException
    );

    // Expired draft review throws 409 Conflict
    const past = new Date(Date.now() - 60_000);
    (mockPrisma.aboutPage.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'default',
      ...payload,
      pendingDraft: draftPayload,
      draftStatus: 'PENDING_REVIEW',
      draftScheduledAt: past,
      draftReviewExpiresAt: past,
      draftUpdatedById: editorActor.id,
      updatedAt: now,
    });
    (mockPrisma.aboutPage.update as jest.Mock).mockResolvedValueOnce({});

    await expect(service.review({ action: 'PUBLISH_NOW' }, adminActor)).rejects.toThrow(
      ConflictException
    );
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
