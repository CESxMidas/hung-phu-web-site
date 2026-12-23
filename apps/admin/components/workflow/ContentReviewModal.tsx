'use client';

import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Loader2,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { ReviewContentAction } from '@hungphu/shared';
import { ApiError, apiFetch } from '@/lib/api-client';
import {
  formatVnDateTime,
  fromVnDatetimeLocalToIso,
  toVnDatetimeLocal,
} from '@/lib/vn-datetime';

export type ReviewResourceType = 'BRAND' | 'BANNER' | 'JOB' | 'ABOUT_DRAFT';

export interface ContentReviewTarget {
  resourceType: ReviewResourceType;
  id: string;
  titleVi: string;
  titleEn?: string;
  authorName?: string | null;
  proposedAt?: Date | string | null;
  reviewExpiresAt?: Date | string | null;
}

interface ContentReviewModalProps {
  target: ContentReviewTarget | null;
  onClose: () => void;
  onCompleted: () => void;
}

const RESOURCE_TITLES: Record<ReviewResourceType, string> = {
  BRAND: 'Duyệt Hệ sinh thái',
  BANNER: 'Duyệt Banner Trang chủ',
  JOB: 'Duyệt Tin tuyển dụng',
  ABOUT_DRAFT: 'Duyệt Bản cập nhật Trang Giới thiệu',
};

function getReviewEndpoint(target: ContentReviewTarget): string {
  switch (target.resourceType) {
    case 'BRAND':
      return `/admin/brands/${target.id}/review`;
    case 'BANNER':
      return `/admin/banners/${target.id}/review`;
    case 'JOB':
      return `/admin/careers/jobs/${target.id}/review`;
    case 'ABOUT_DRAFT':
      return '/admin/about/review';
  }
}

function ContentReviewModalBody({
  target,
  onClose,
  onCompleted,
}: Omit<ContentReviewModalProps, 'target'> & { target: ContentReviewTarget }) {
  const [scheduleLocal, setScheduleLocal] = useState(() =>
    toVnDatetimeLocal(target.proposedAt ?? null)
  );
  const [rejectionReason, setRejectionReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, submitting]);

  async function submitAction(action: ReviewContentAction): Promise<void> {
    let scheduledAt: string | null = null;
    if (action === 'SCHEDULE') {
      const converted = fromVnDatetimeLocalToIso(scheduleLocal);
      if (!converted) {
        toast.error('Vui lòng chọn ngày giờ hẹn lịch theo giờ Việt Nam (UTC+7).');
        return;
      }
      if (new Date(converted).getTime() <= Date.now()) {
        toast.error('Thời điểm hẹn lịch phải nằm ở tương lai.');
        return;
      }
      scheduledAt = converted;
    }

    if (action === 'REJECT' && rejectionReason.trim().length < 3) {
      toast.error('Vui lòng nhập lý do từ chối (tối thiểu 3 ký tự).');
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch(getReviewEndpoint(target), {
        method: 'POST',
        body: JSON.stringify({
          action,
          ...(action === 'SCHEDULE' ? { scheduledAt } : {}),
          ...(action === 'REJECT' ? { rejectionReason: rejectionReason.trim() } : {}),
        }),
      });

      toast.success(
        action === 'PUBLISH_NOW'
          ? 'Đã duyệt và xuất bản ngay.'
          : action === 'SCHEDULE'
            ? 'Đã duyệt và hẹn lịch tự động hiển thị.'
            : action === 'REJECT'
              ? 'Đã từ chối và ghi rõ lý do.'
              : 'Đã trả hồ sơ về trạng thái Nháp.'
      );
      onCompleted();
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        toast.warning(error.message);
        onCompleted();
        onClose();
        return;
      }
      toast.error(error instanceof ApiError ? error.message : 'Không thể phê duyệt lúc này.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="content-review-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-brand-primary/15 bg-surface shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-brand-primary/10 px-6 py-4">
          <div className="min-w-0">
            <h2 id="content-review-modal-title" className="text-lg font-bold text-brand-primary">
              {RESOURCE_TITLES[target.resourceType]}
            </h2>
            <p className="mt-0.5 truncate text-sm font-medium text-text-main">{target.titleVi}</p>
            {target.authorName ? (
              <p className="mt-0.5 text-xs text-text-main/65">Người tạo: {target.authorName}</p>
            ) : null}
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Đóng hộp thoại phê duyệt"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-brand-primary/15 text-text-main/70 hover:bg-surface-soft"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          {target.proposedAt || target.reviewExpiresAt ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <div className="space-y-1">
                {target.proposedAt ? (
                  <p>
                    <strong>Thời gian đề xuất từ nhân viên:</strong>{' '}
                    {formatVnDateTime(target.proposedAt)} (UTC+7)
                  </p>
                ) : null}
                {target.reviewExpiresAt ? (
                  <p>
                    <strong>Hạn chót duyệt:</strong> {formatVnDateTime(target.reviewExpiresAt)}{' '}
                    (quá hạn sẽ tự trả về Nháp)
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="rounded-xl border border-brand-primary/12 bg-surface-soft/55 p-4">
            <label
              htmlFor="content-review-schedule"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-brand-primary"
            >
              <CalendarClock className="h-4 w-4" aria-hidden="true" />
              <span>Hẹn lịch tự động hiển thị (Giờ Việt Nam — UTC+7)</span>
            </label>
            <input
              id="content-review-schedule"
              type="datetime-local"
              value={scheduleLocal}
              onChange={(event) => setScheduleLocal(event.target.value)}
              className="min-h-11 w-full cursor-pointer rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-red-200/80 bg-red-50/40 p-4">
            <label
              htmlFor="content-review-reject-reason"
              className="mb-1.5 block text-xs font-semibold text-red-800"
            >
              Lý do từ chối (bắt buộc nếu chọn Từ chối)
            </label>
            <textarea
              id="content-review-reject-reason"
              rows={2}
              value={rejectionReason}
              onChange={(event) => setRejectionReason(event.target.value)}
              placeholder="Ghi rõ nội dung cần chỉnh sửa..."
              className="w-full rounded-xl border border-red-200 bg-surface p-3 text-sm text-text-main focus:border-red-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-brand-primary/10 bg-surface-soft/40 px-6 py-4">
          <button
            type="button"
            disabled={submitting}
            onClick={() => void submitAction('RETURN_TO_DRAFT')}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-xs font-semibold text-text-main hover:bg-surface-soft disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Trả về Nháp</span>
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => void submitAction('REJECT')}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-red-700 px-4 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50"
          >
            <XCircle className="h-4 w-4" aria-hidden="true" />
            <span>Từ chối</span>
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => void submitAction('SCHEDULE')}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-brand-secondary px-4 text-xs font-semibold text-white hover:bg-brand-secondary/90 disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <CalendarClock className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Duyệt & Hẹn lịch</span>
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => void submitAction('PUBLISH_NOW')}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-brand-primary px-4 text-xs font-semibold text-white hover:bg-brand-primary/90 disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Xuất bản ngay</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function ContentReviewModal({
  target,
  onClose,
  onCompleted,
}: ContentReviewModalProps) {
  if (!target) {
    return null;
  }
  return (
    <ContentReviewModalBody
      key={`${target.resourceType}-${target.id}`}
      target={target}
      onClose={onClose}
      onCompleted={onCompleted}
    />
  );
}
