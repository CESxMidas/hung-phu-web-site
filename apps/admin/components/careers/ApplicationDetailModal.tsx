'use client';

import {
  Calendar,
  ExternalLink,
  FileText,
  Loader2,
  Mail,
  Phone,
  Trash2,
  X,
} from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { JobApplication, JobApplicationStatus } from '@hungphu/shared';
import { ApiError, apiFetch } from '@/lib/api-client';
import { formatVnDateTime } from '@/lib/vn-datetime';

interface ApplicationDetailModalProps {
  application: JobApplication;
  isAdmin: boolean;
  onClose: () => void;
  onUpdated: () => void;
}

export const APPLICATION_STATUS_LABELS: Record<JobApplicationStatus, string> = {
  NEW: 'Mới',
  REVIEWING: 'Đang xem',
  INTERVIEW: 'Phỏng vấn',
  HIRED: 'Đã tuyển',
  REJECTED: 'Từ chối',
};

export function ApplicationDetailModal({
  application,
  isAdmin,
  onClose,
  onUpdated,
}: ApplicationDetailModalProps) {
  const [status, setStatus] = useState<JobApplicationStatus>(application.status);
  const [adminNote, setAdminNote] = useState(application.adminNote ?? '');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  async function handleSave(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!application) {
      return;
    }

    setSaving(true);
    try {
      await apiFetch(`/admin/careers/applications/${application.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          adminNote: adminNote.trim() || null,
        }),
      });
      toast.success('Đã cập nhật trạng thái và ghi chú hồ sơ.');
      onUpdated();
      onClose();
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : 'Không thể cập nhật hồ sơ lúc này.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(): Promise<void> {
    if (!application) {
      return;
    }
    setDeleting(true);
    try {
      await apiFetch(`/admin/careers/applications/${application.id}`, {
        method: 'DELETE',
      });
      toast.success('Đã xóa hồ sơ ứng tuyển.');
      onUpdated();
      onClose();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không thể xóa hồ sơ.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-detail-title"
        onClick={(event) => event.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-brand-primary/15 bg-surface p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-brand-primary/12 pb-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-brand-secondary">
              {application.job
                ? `${application.job.titleVi} — ${application.job.departmentVi}`
                : 'Hồ sơ ứng tuyển'}
            </p>
            <h2 id="app-detail-title" className="mt-1 text-xl font-bold text-brand-primary">
              {application.fullName}
            </h2>
            <p className="mt-0.5 text-xs text-text-main/70">
              Nộp lúc {formatVnDateTime(application.createdAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-brand-primary/15 bg-surface-soft/70 text-text-main hover:bg-surface-soft"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 grid gap-3 rounded-xl border border-brand-primary/12 bg-surface-soft/45 p-4 text-sm sm:grid-cols-2">
          <div className="flex items-center gap-2">
            <Phone className="h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
            <a href={`tel:${application.phone}`} className="font-semibold text-brand-primary hover:underline">
              {application.phone}
            </a>
          </div>
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
            <a href={`mailto:${application.email}`} className="truncate font-medium text-brand-secondary hover:underline">
              {application.email}
            </a>
          </div>
          {application.dateOfBirth ? (
            <div className="flex items-center gap-2 sm:col-span-2">
              <Calendar className="h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
              <span>Ngày sinh: {application.dateOfBirth.slice(0, 10)}</span>
            </div>
          ) : null}
        </div>

        <div className="mt-4 space-y-2 rounded-xl border border-brand-primary/15 bg-surface p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-text-main/70">
            Hồ sơ CV đính kèm
          </p>
          <div className="flex flex-wrap gap-3">
            {application.cvFileUrl ? (
              <a
                href={application.cvFileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white hover:bg-brand-primary/90"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>Mở / Tải tệp CV ({application.cvFileName || 'CV'})</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : null}

            {application.cvLinkUrl ? (
              <a
                href={application.cvLinkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-brand-primary/25 bg-surface-soft px-4 text-sm font-semibold text-brand-primary hover:bg-surface-soft/80"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span>Mở Link CV trực tuyến</span>
              </a>
            ) : null}
          </div>
        </div>

        {application.coverNote ? (
          <div className="mt-4 rounded-xl border border-brand-primary/12 bg-surface-soft/35 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-main/70">
              Lời nhắn / Tóm tắt kinh nghiệm
            </p>
            <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-text-main">
              {application.coverNote}
            </p>
          </div>
        ) : null}

        <form onSubmit={handleSave} className="mt-5 space-y-4 border-t border-brand-primary/12 pt-5">
          <div>
            <label htmlFor="app-status" className="block text-sm font-medium text-text-main">
              Trạng thái xử lý
            </label>
            <select
              id="app-status"
              value={status}
              onChange={(event) => setStatus(event.target.value as JobApplicationStatus)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm"
            >
              {(Object.keys(APPLICATION_STATUS_LABELS) as JobApplicationStatus[]).map((key) => (
                <option key={key} value={key}>
                  {APPLICATION_STATUS_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="app-note" className="block text-sm font-medium text-text-main">
              Ghi chú tuyển dụng nội bộ
            </label>
            <textarea
              id="app-note"
              rows={3}
              value={adminNote}
              onChange={(event) => setAdminNote(event.target.value)}
              placeholder="Ghi nhận lịch phỏng vấn, đánh giá ứng viên..."
              className="mt-1.5 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div>
              {isAdmin ? (
                confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={handleDelete}
                      className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                    >
                      {deleting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                      <span>Xác nhận xóa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-brand-primary/20 px-3 text-sm"
                    >
                      Hủy
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 px-4 text-sm font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>Xóa hồ sơ</span>
                  </button>
                )
              ) : null}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-brand-primary/20 bg-surface px-5 text-sm font-semibold text-text-main hover:bg-surface-soft"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-brand-primary px-6 text-sm font-semibold text-white shadow-sm hover:bg-brand-primary/90 disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                <span>Lưu cập nhật</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
