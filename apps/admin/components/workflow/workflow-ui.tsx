'use client';

import {
  AlertTriangle,
  CalendarClock,
  Clock,
  Clock3,
  Eye,
  EyeOff,
  FileEdit,
  XCircle,
} from 'lucide-react';
import { formatVnDateTime, formatVnShortDateTime, isFutureDate } from '@/lib/vn-datetime';

export type WorkflowCategoryKey =
  | 'VISIBLE'
  | 'SCHEDULED'
  | 'PENDING_REVIEW'
  | 'DRAFT'
  | 'REJECTED'
  | 'HIDDEN'
  | 'EXPIRED';

export type WorkflowTabKey = 'ALL' | WorkflowCategoryKey;

export interface WorkflowClassifiable {
  status: string;
  isActive?: boolean;
  scheduledAt?: Date | string | null;
  startAt?: Date | string | null;
  endAt?: Date | string | null;
  publishedAt?: Date | string | null;
}

export function classifyWorkflowItem(item: WorkflowClassifiable): WorkflowCategoryKey {
  if (item.status === 'DRAFT') {
    return 'DRAFT';
  }
  if (item.status === 'PENDING_REVIEW') {
    return 'PENDING_REVIEW';
  }
  if (item.status === 'REJECTED') {
    return 'REJECTED';
  }
  if (item.isActive === false) {
    return 'HIDDEN';
  }
  const goLiveAt = item.startAt ?? item.scheduledAt;
  if (isFutureDate(goLiveAt)) {
    return 'SCHEDULED';
  }
  if (item.endAt && !isFutureDate(item.endAt)) {
    return 'EXPIRED';
  }
  return 'VISIBLE';
}

export function computeWorkflowTabCounts(
  items: WorkflowClassifiable[]
): Record<WorkflowTabKey, number> {
  const counts: Record<WorkflowTabKey, number> = {
    ALL: items.length,
    VISIBLE: 0,
    SCHEDULED: 0,
    PENDING_REVIEW: 0,
    DRAFT: 0,
    REJECTED: 0,
    HIDDEN: 0,
    EXPIRED: 0,
  };
  for (const item of items) {
    counts[classifyWorkflowItem(item)] += 1;
  }
  return counts;
}

export function WorkflowFilterTabs({
  activeTab,
  onChange,
  counts,
  includeExpired = false,
}: {
  activeTab: WorkflowTabKey;
  onChange: (next: WorkflowTabKey) => void;
  counts: Record<WorkflowTabKey, number>;
  includeExpired?: boolean;
}) {
  const tabs: Array<{ key: WorkflowTabKey; label: string }> = [
    { key: 'ALL', label: 'Tất cả' },
    { key: 'VISIBLE', label: 'Đang hiển thị' },
    { key: 'SCHEDULED', label: 'Hẹn lịch' },
    { key: 'PENDING_REVIEW', label: 'Chờ duyệt' },
    { key: 'DRAFT', label: 'Nháp' },
    { key: 'REJECTED', label: 'Từ chối' },
    ...(includeExpired ? [{ key: 'EXPIRED' as const, label: 'Đã hết hạn' }] : []),
    { key: 'HIDDEN', label: 'Đang ẩn' },
  ];

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      role="tablist"
      aria-label="Lọc theo trạng thái quy trình"
    >
      {tabs.map((tab) => {
        const active = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.key)}
            className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
              active
                ? 'bg-brand-primary text-white shadow-xs'
                : 'border border-brand-primary/15 bg-surface text-text-main hover:bg-surface-soft'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                active ? 'bg-white/20 text-white' : 'bg-surface-soft text-text-main/70'
              }`}
            >
              {counts[tab.key]}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function WorkflowStatusBadge({
  item,
  reviewExpiresAt,
}: {
  item: WorkflowClassifiable;
  reviewExpiresAt?: Date | string | null;
}) {
  const category = classifyWorkflowItem(item);
  const goLiveAt = item.startAt ?? item.scheduledAt;

  if (category === 'VISIBLE') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-brand-primary">
        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Đang hiển thị</span>
      </span>
    );
  }
  if (category === 'SCHEDULED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-brand-secondary">
        <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Hẹn lịch ({formatVnShortDateTime(goLiveAt)})</span>
      </span>
    );
  }
  if (category === 'PENDING_REVIEW') {
    const hasProposal = isFutureDate(goLiveAt);
    return (
      <div className="flex flex-col items-start gap-1">
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Chờ duyệt</span>
        </span>
        {hasProposal ? (
          <span className="text-[11px] font-medium text-brand-secondary">
            Đề xuất: {formatVnShortDateTime(goLiveAt)} VN
          </span>
        ) : null}
        {reviewExpiresAt ? (
          <span className="text-[11px] text-text-main/65">
            Hạn duyệt: {formatVnShortDateTime(reviewExpiresAt)} VN
          </span>
        ) : null}
      </div>
    );
  }
  if (category === 'REJECTED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-800">
        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Từ chối</span>
      </span>
    );
  }
  if (category === 'EXPIRED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-800">
        <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Đã hết hạn</span>
      </span>
    );
  }
  if (category === 'HIDDEN') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-text-main/10 px-2.5 py-1 text-xs font-semibold text-text-main/75">
        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Đang ẩn</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-surface-soft px-2.5 py-1 text-xs font-semibold text-text-main/80">
      <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
      <span>Nháp</span>
    </span>
  );
}

export function WorkflowAlertBanner({
  status,
  rejectionReason,
  autoReturnedReason,
  reviewExpiresAt,
  proposedAt,
}: {
  status: string;
  rejectionReason?: string | null;
  autoReturnedReason?: string | null;
  reviewExpiresAt?: Date | string | null;
  proposedAt?: Date | string | null;
}) {
  if (status === 'REJECTED' && rejectionReason) {
    return (
      <div
        role="alert"
        className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-relaxed text-red-800"
      >
        <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-semibold">Bị từ chối bởi Quản lý:</p>
          <p className="mt-0.5">{rejectionReason}</p>
        </div>
      </div>
    );
  }

  if (status === 'DRAFT' && autoReturnedReason) {
    return (
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950"
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        <div>
          <p className="font-semibold">Hệ thống tự động trả về Nháp:</p>
          <p className="mt-0.5">{autoReturnedReason}</p>
        </div>
      </div>
    );
  }

  if (status === 'PENDING_REVIEW') {
    return (
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-950"
      >
        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        <div className="space-y-0.5">
          <p className="font-semibold">Hồ sơ đang chờ Quản lý (ADMIN) phê duyệt.</p>
          {proposedAt && isFutureDate(proposedAt) ? (
            <p>Lịch đề xuất xuất bản: {formatVnDateTime(proposedAt)} (UTC+7).</p>
          ) : null}
          {reviewExpiresAt ? (
            <p>Hạn chót duyệt: {formatVnDateTime(reviewExpiresAt)} (UTC+7). Quá hạn hệ thống tự trả về Nháp.</p>
          ) : null}
        </div>
      </div>
    );
  }

  return null;
}
