import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import type { AuthUser } from '@hungphu/shared';

export const REVIEW_EXPIRED_ERROR_CODE = 'REVIEW_EXPIRED_RETURNED_TO_DRAFT';
export const DEFAULT_REVIEW_TIMEOUT_HOURS = 72;

export function getReviewTimeoutHours(): number {
  const raw = Number(process.env.CMS_REVIEW_TIMEOUT_HOURS);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_REVIEW_TIMEOUT_HOURS;
}

/**
 * Tính hạn chót chờ duyệt = min(now + timeoutHours, proposedAt nếu ở tương lai).
 */
export function computeReviewExpiresAt(
  now: Date,
  proposedAt?: Date | null,
  timeoutHours: number = getReviewTimeoutHours()
): Date {
  const safeHours =
    Number.isFinite(timeoutHours) && timeoutHours > 0 ? timeoutHours : 72;
  const timeoutDeadline = new Date(now.getTime() + safeHours * 60 * 60 * 1000);
  if (proposedAt && proposedAt.getTime() > now.getTime()) {
    return new Date(Math.min(timeoutDeadline.getTime(), proposedAt.getTime()));
  }
  return timeoutDeadline;
}

export function assertFutureScheduleDate(
  date: Date | null | undefined,
  now: Date = new Date(),
  message = 'Thời gian hẹn lịch xuất bản phải nằm ở tương lai'
): void {
  if (date && date.getTime() <= now.getTime()) {
    throw new BadRequestException(message);
  }
}

export function isReviewExpired(
  status: string | null | undefined,
  reviewExpiresAt: Date | null | undefined,
  proposedAt: Date | null | undefined,
  now: Date = new Date()
): boolean {
  if (status !== 'PENDING_REVIEW') {
    return false;
  }
  const expiredByDeadline = Boolean(
    reviewExpiresAt && reviewExpiresAt.getTime() <= now.getTime()
  );
  const expiredBySchedule = Boolean(
    proposedAt && proposedAt.getTime() <= now.getTime()
  );
  return expiredByDeadline || expiredBySchedule;
}

export function buildAutoReturnedReason(
  reviewExpiresAt: Date | null | undefined,
  proposedAt: Date | null | undefined,
  now: Date = new Date(),
  timeoutHours: number = getReviewTimeoutHours()
): string {
  if (proposedAt && proposedAt.getTime() <= now.getTime()) {
    return 'Đã quá thời điểm đề xuất xuất bản nhưng chưa được duyệt nên hệ thống tự động trả về Nháp.';
  }
  if (reviewExpiresAt && reviewExpiresAt.getTime() <= now.getTime()) {
    return `Đã quá hạn chờ duyệt (${timeoutHours} giờ) nên hệ thống tự động trả về Nháp.`;
  }
  return 'Hồ sơ chờ duyệt đã hết hiệu lực và được tự động trả về Nháp.';
}

export function throwReviewExpiredError(reason?: string | null): never {
  throw new ConflictException({
    statusCode: 409,
    errorCode: REVIEW_EXPIRED_ERROR_CODE,
    message:
      reason ||
      'Mục này đã quá hạn chờ duyệt hoặc quá giờ đề xuất xuất bản và đã tự động trả về Nháp. Vui lòng gửi duyệt lại.',
  });
}

export function assertAdminOnlyAction(actor: AuthUser, message: string): void {
  if (actor.role !== 'ADMIN') {
    throw new ForbiddenException(message);
  }
}

/**
 * Nhân viên (EDITOR) chỉ được chỉnh sửa hoặc thu hồi/xóa nội dung chưa xuất bản do chính mình tạo (hoặc khi createdById còn trống chưa gán).
 * Nội dung đã xuất bản (PUBLISHED) chỉ ADMIN mới được chỉnh sửa trực tiếp hoặc ẩn/đưa về nháp.
 */
export function assertCanModifyWorkflowItem(
  actor: AuthUser,
  item: {
    status: string;
    createdById?: string | null;
  },
  actionLabel = 'chỉnh sửa'
): void {
  if (actor.role === 'ADMIN') {
    return;
  }
  if (item.status === 'PUBLISHED') {
    throw new ForbiddenException(
      `Chỉ Quản lý (ADMIN) mới có quyền ${actionLabel} nội dung đã xuất bản.`
    );
  }
  if (item.createdById && item.createdById !== actor.id) {
    throw new ForbiddenException(
      `Nhân viên chỉ được ${actionLabel} nội dung do chính mình tạo.`
    );
  }
}

export function normalizeStartOfDayVN(date: Date = new Date()): Date {
  // Múi giờ Việt Nam (UTC+7): tính mốc 00:00:00 ngày hiện tại theo giờ VN rồi đổi về UTC Date
  const vnOffsetMs = 7 * 60 * 60 * 1000;
  const vnNow = new Date(date.getTime() + vnOffsetMs);
  const startOfDayVnUtcMs =
    Date.UTC(vnNow.getUTCFullYear(), vnNow.getUTCMonth(), vnNow.getUTCDate()) -
    vnOffsetMs;
  return new Date(startOfDayVnUtcMs);
}
