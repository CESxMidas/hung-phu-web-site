export interface BrandVisibilityRecord {
  status: string;
  isActive: boolean;
  deletedAt?: Date | string | null;
  scheduledAt?: Date | string | null;
}

/**
 * Điều kiện Prisma `where` dùng chung để kiểm tra Hệ sinh thái đang hiển thị công khai.
 */
export function isBrandPublic(now = new Date()) {
  return {
    status: 'PUBLISHED' as const,
    isActive: true,
    deletedAt: null,
    OR: [{ scheduledAt: null }, { scheduledAt: { lte: now } }],
  };
}

/**
 * Kiểm tra bản ghi Brand đã tải về có đang hiển thị công khai tại thời điểm `now` không.
 */
export function isBrandRecordPublic(
  brand: BrandVisibilityRecord | null | undefined,
  now = new Date()
): boolean {
  if (!brand || !brand.isActive || brand.deletedAt || brand.status !== 'PUBLISHED') {
    return false;
  }
  if (!brand.scheduledAt) {
    return true;
  }
  const scheduled =
    brand.scheduledAt instanceof Date ? brand.scheduledAt : new Date(brand.scheduledAt);
  if (Number.isNaN(scheduled.getTime())) {
    return false;
  }
  return scheduled.getTime() <= now.getTime();
}
