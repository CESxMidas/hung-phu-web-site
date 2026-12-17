import type { BannerPlacement } from '@hungphu/shared';

/**
 * Điều kiện Prisma `where` dùng chung để kiểm tra Banner đang hiển thị công khai tại thời điểm `now`.
 */
export function isBannerPublic(now = new Date(), placement: BannerPlacement = 'HOME_HERO') {
  return {
    placement,
    deletedAt: null,
    isActive: true,
    OR: [{ startAt: null }, { startAt: { lte: now } }],
    AND: [{ OR: [{ endAt: null }, { endAt: { gt: now } }] }],
  };
}
