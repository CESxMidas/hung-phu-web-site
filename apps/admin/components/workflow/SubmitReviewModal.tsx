'use client';

import { CalendarClock, Loader2, Send, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ApiError, apiFetch } from '@/lib/api-client';
import { fromVnDatetimeLocalToIso, toVnDatetimeLocal } from '@/lib/vn-datetime';

export type SubmitReviewResourceType = 'POST' | 'BRAND' | 'BANNER' | 'JOB' | 'ABOUT_DRAFT';

export interface SubmitReviewTarget {
  resourceType: SubmitReviewResourceType;
  id: string;
  titleVi: string;
  proposedAt?: Date | string | null;
}

interface SubmitReviewModalProps {
  target: SubmitReviewTarget | null;
  onClose: () => void;
  onSubmitted: () => void;
}

function getSubmitEndpoint(target: SubmitReviewTarget): string {
  switch (target.resourceType) {
    case 'POST':
      return `/admin/posts/${target.id}/submit-review`;
    case 'BRAND':
      return `/admin/brands/${target.id}/submit-review`;
    case 'BANNER':
      return `/admin/banners/${target.id}/submit-review`;
    case 'JOB':
      return `/admin/careers/jobs/${target.id}/submit-review`;
    case 'ABOUT_DRAFT':
      return '/admin/about/submit-review';
  }
}

function SubmitReviewModalBody({
  target,
  onClose,
  onSubmitted,
}: Omit<SubmitReviewModalProps, 'target'> & { target: SubmitReviewTarget }) {
  const [scheduleLocal, setScheduleLocal] = useState(() =>
    toVnDatetimeLocal(target.proposedAt ?? null)
  );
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

  async function handleSubmit(): Promise<void> {
    let scheduledAt: string | null | undefined;
    if (scheduleLocal.trim()) {
      const converted = fromVnDatetimeLocalToIso(scheduleLocal);
      if (!converted) {
        toast.error('Thời gian đề xuất không hợp lệ.');
        return;
      }
      if (new Date(converted).getTime() <= Date.now()) {
        toast.error('Thời gian đề xuất xuất bản phải ở trong tương lai.');
        return;
      }
      scheduledAt = converted;
    } else if (target.proposedAt) {
      scheduledAt = null;
    }

    setSubmitting(true);
    try {
      await apiFetch(getSubmitEndpoint(target), {
        method: 'POST',
        body: JSON.stringify(scheduledAt !== undefined ? { scheduledAt } : {}),
      });
      toast.success('Đã gửi hồ sơ chờ Quản lý (ADMIN) duyệt.');
      onSubmitted();
      onClose();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không thể gửi duyệt lúc này.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-review-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-brand-primary/15 bg-surface p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="submit-review-modal-title" className="text-lg font-bold text-brand-primary">
              Gửi duyệt lên Quản lý
            </h2>
            <p className="mt-0.5 truncate text-sm font-medium text-text-main">{target.titleVi}</p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-brand-primary/15 text-text-main/70 hover:bg-surface-soft"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-brand-primary/12 bg-surface-soft/55 p-4">
            <label
              htmlFor="submit-review-schedule"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-brand-primary"
            >
              <CalendarClock className="h-4 w-4" aria-hidden="true" />
              <span>Đề xuất giờ đăng dự kiến (Tùy chọn — UTC+7)</span>
            </label>
            <input
              id="submit-review-schedule"
              type="datetime-local"
              value={scheduleLocal}
              onChange={(event) => setScheduleLocal(event.target.value)}
              className="min-h-11 w-full cursor-pointer rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-text-main/70">
              Nếu bỏ trống, Quản lý sẽ chọn xuất bản ngay hoặc đặt lịch khi phê duyệt. Nếu quá giờ đề xuất hoặc quá 72 giờ chưa duyệt, hệ thống tự trả về Nháp.
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-brand-primary/20 px-4 text-sm font-medium text-text-main hover:bg-surface-soft"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleSubmit()}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white hover:bg-brand-primary/90 disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Gửi chờ duyệt</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function SubmitReviewModal({
  target,
  onClose,
  onSubmitted,
}: SubmitReviewModalProps) {
  if (!target) {
    return null;
  }
  return (
    <SubmitReviewModalBody
      key={`${target.resourceType}-${target.id}`}
      target={target}
      onClose={onClose}
      onSubmitted={onSubmitted}
    />
  );
}
