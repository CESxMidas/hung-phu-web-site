import { AboutPageContentSchema, DEFAULT_ABOUT_PAGE } from '@hungphu/shared';
import type { PrismaService } from '../prisma/prisma.service';
import type { ContentEventsService } from './content-events.service';
import { ReviewExpirationService } from './review-expiration.service';
import { computeReviewExpiresAt } from './workflow-policy';

describe('ReviewExpirationService & workflow policy', () => {
  const now = new Date('2026-12-23T10:00:00.000Z');

  it('computeReviewExpiresAt returns min(now + timeoutHours, proposedAt)', () => {
    const farFuture = new Date('2026-12-30T10:00:00.000Z');
    const nearFuture = new Date('2026-12-23T15:00:00.000Z');

    expect(computeReviewExpiresAt(now, farFuture, 72).toISOString()).toBe(
      '2026-12-26T10:00:00.000Z'
    );
    expect(computeReviewExpiresAt(now, nearFuture, 72).toISOString()).toBe(
      '2026-12-23T15:00:00.000Z'
    );
    expect(computeReviewExpiresAt(now, null, 72).toISOString()).toBe(
      '2026-12-26T10:00:00.000Z'
    );
  });

  it('expires overdue PENDING_REVIEW records across all 5 modules, writes AUTO_EXPIRE_TO_DRAFT revision, and notifies SSE', async () => {
    const tx = {
      post: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      postDraft: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      postRevision: { create: jest.fn().mockResolvedValue({}) },
    };

    const mockPrisma = {
      post: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'post-1',
            slug: 'tin-qua-han',
            titleVi: 'Tin quá hạn',
            titleEn: 'Expired Post',
            excerptVi: null,
            excerptEn: null,
            contentVi: 'Nội dung dài hơn mười ký tự.',
            contentEn: 'English content longer than ten chars.',
            thumbnailUrl: null,
            brandId: null,
            status: 'PENDING_REVIEW',
            rejectionReason: null,
            publishedAt: null,
            scheduledAt: new Date('2026-12-23T09:00:00.000Z'),
            reviewExpiresAt: new Date('2026-12-23T09:00:00.000Z'),
            version: 3,
          },
        ]),
      },
      postDraft: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'draft-1',
            postId: 'post-2',
            titleVi: 'Nháp quá hạn',
            titleEn: 'Expired Draft',
            excerptVi: null,
            excerptEn: null,
            contentVi: 'Nội dung dài hơn mười ký tự.',
            contentEn: 'English content longer than ten chars.',
            thumbnailUrl: null,
            brandId: null,
            status: 'PENDING_REVIEW',
            scheduledAt: null,
            reviewExpiresAt: new Date('2026-12-22T09:00:00.000Z'),
            version: 1,
            post: { id: 'post-2', slug: 'tin-goc', version: 2 },
          },
        ]),
      },
      brand: {
        updateMany: jest
          .fn()
          .mockResolvedValueOnce({ count: 1 })
          .mockResolvedValueOnce({ count: 0 }),
      },
      banner: {
        updateMany: jest
          .fn()
          .mockResolvedValueOnce({ count: 0 })
          .mockResolvedValueOnce({ count: 1 }),
      },
      jobPosting: {
        updateMany: jest
          .fn()
          .mockResolvedValueOnce({ count: 1 })
          .mockResolvedValueOnce({ count: 0 }),
      },
      aboutPage: {
        updateMany: jest
          .fn()
          .mockResolvedValueOnce({ count: 0 })
          .mockResolvedValueOnce({ count: 1 }),
      },
      $transaction: jest.fn((cb: (client: typeof tx) => Promise<unknown>) => cb(tx)),
    } as unknown as PrismaService;

    const mockContentEvents = {
      notify: jest.fn(),
    } as unknown as ContentEventsService;

    const service = new ReviewExpirationService(mockPrisma, mockContentEvents);
    const result = await service.expireOverdueReviews(now);

    expect(result).toEqual({
      posts: 1,
      postDrafts: 1,
      brands: 1,
      banners: 1,
      jobs: 1,
      aboutDrafts: 1,
    });
    expect(tx.postRevision.create).toHaveBeenCalledTimes(2);
    expect(tx.postRevision.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        postId: 'post-1',
        actorId: null,
        action: 'AUTO_EXPIRE_TO_DRAFT',
      }),
    });
    expect(mockContentEvents.notify).toHaveBeenCalledWith('posts');
    expect(mockContentEvents.notify).toHaveBeenCalledWith('brands');
    expect(mockContentEvents.notify).toHaveBeenCalledWith('banners');
    expect(mockContentEvents.notify).toHaveBeenCalledWith('careers');
    expect(mockContentEvents.notify).toHaveBeenCalledWith('about');
  });

  it('applyApprovedAboutDrafts promotes pendingDraft into live AboutPage when due', async () => {
    const validContent = AboutPageContentSchema.parse({
      heroImageUrl: DEFAULT_ABOUT_PAGE.heroImageUrl,
      heroTitleVi: 'Về Hưng Phú (Đã lên lịch)',
      heroTitleEn: DEFAULT_ABOUT_PAGE.heroTitleEn,
      heroSubtitleVi: DEFAULT_ABOUT_PAGE.heroSubtitleVi,
      heroSubtitleEn: DEFAULT_ABOUT_PAGE.heroSubtitleEn,
      storyTitleVi: DEFAULT_ABOUT_PAGE.storyTitleVi,
      storyTitleEn: DEFAULT_ABOUT_PAGE.storyTitleEn,
      storyContentVi: DEFAULT_ABOUT_PAGE.storyContentVi,
      storyContentEn: DEFAULT_ABOUT_PAGE.storyContentEn,
      storyImageUrl: DEFAULT_ABOUT_PAGE.storyImageUrl,
      stats: DEFAULT_ABOUT_PAGE.stats,
      visionTitleVi: DEFAULT_ABOUT_PAGE.visionTitleVi,
      visionTitleEn: DEFAULT_ABOUT_PAGE.visionTitleEn,
      visionBodyVi: DEFAULT_ABOUT_PAGE.visionBodyVi,
      visionBodyEn: DEFAULT_ABOUT_PAGE.visionBodyEn,
      missionTitleVi: DEFAULT_ABOUT_PAGE.missionTitleVi,
      missionTitleEn: DEFAULT_ABOUT_PAGE.missionTitleEn,
      missionBodyVi: DEFAULT_ABOUT_PAGE.missionBodyVi,
      missionBodyEn: DEFAULT_ABOUT_PAGE.missionBodyEn,
      coreValues: DEFAULT_ABOUT_PAGE.coreValues,
      futurePlans: DEFAULT_ABOUT_PAGE.futurePlans,
    });

    const mockPrisma = {
      aboutPage: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'default',
          updatedById: 'admin-1',
          draftUpdatedById: 'editor-1',
          draftApprovedToApplyAt: new Date('2026-12-23T09:30:00.000Z'),
          pendingDraft: validContent,
        }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    } as unknown as PrismaService;

    const mockContentEvents = {
      notify: jest.fn(),
    } as unknown as ContentEventsService;

    const service = new ReviewExpirationService(mockPrisma, mockContentEvents);
    const applied = await service.applyApprovedAboutDrafts(now);

    expect(applied).toBe(true);
    expect(mockPrisma.aboutPage.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'default', draftApprovedToApplyAt: { not: null, lte: now } },
        data: expect.objectContaining({
          heroTitleVi: 'Về Hưng Phú (Đã lên lịch)',
          updatedById: 'editor-1',
          draftStatus: null,
          draftApprovedToApplyAt: null,
        }),
      })
    );
    expect(mockContentEvents.notify).toHaveBeenCalledWith('about');
  });
});
