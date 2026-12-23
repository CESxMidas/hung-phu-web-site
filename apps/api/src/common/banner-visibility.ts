import type { BannerPlacement } from '@hungphu/shared';

/**
 * Điều kiện Prisma `where` dùng chung để kiểm tra Banner đang hiển thị công khai tại thời điểm `now`.
 */
export function isBannerPublic(now = new Date(), placement: BannerPlacement = 'HOME_HERO') {
  return {
    placement,
    deletedAt: null,
    status: 'PUBLISHED' as const,
    isActive: true,
    OR: [{ startAt: null }, { startAt: { lte: now } }],
    AND: [{ OR: [{ endAt: null }, { endAt: { gt: now } }] }],
  };
}

export function isBannerRecordPublic(
  banner: {
    status: string;
    isActive: boolean;
    deletedAt?: Date | string | null;
    startAt?: Date | string | null;
    endAt?: Date | string | null;
  },
  now = new Date()
): boolean {
  if (!banner.isActive || banner.deletedAt || banner.status !== 'PUBLISHED') {
    return false;
  }
  if (banner.startAt) {
    const start = banner.startAt instanceof Date ? banner.startAt : new Date(banner.startAt);
    if (Number.isNaN(start.getTime()) || start.getTime() > now.getTime()) {
      return false;
    }
  }
  if (banner.endAt) {
    const end = banner.endAt instanceof Date ? banner.endAt : new Date(banner.endAt);
    if (Number.isNaN(end.getTime()) || end.getTime() <= now.getTime()) {
      return false;
    }
  }
  return true;
}
