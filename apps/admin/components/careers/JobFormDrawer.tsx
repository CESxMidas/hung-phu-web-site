'use client';

import {
  CalendarClock,
  CheckCircle2,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  Save,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  CreateJobPostingRequestSchema,
  type JobEmploymentType,
  type JobPosting,
  UpdateJobPostingRequestSchema,
} from '@hungphu/shared';
import { useAdminSession } from '@/components/AdminSessionProvider';
import { WorkflowAlertBanner } from '@/components/workflow/workflow-ui';
import { ApiError, apiFetch } from '@/lib/api-client';
import { uploadSingleImage } from '@/lib/cloudinary-upload';
import {
  fromVnDatetimeLocalToIso,
  isFutureDate,
  toVnDatetimeLocal,
} from '@/lib/vn-datetime';

type VisibilityMode = 'VISIBLE_NOW' | 'SCHEDULED' | 'HIDDEN' | 'DRAFT';

function resolveInitialJobMode(job: JobPosting | null): VisibilityMode {
  if (!job) return 'VISIBLE_NOW';
  if (job.status !== 'PUBLISHED') return 'DRAFT';
  if (!job.isActive) return 'HIDDEN';
  if (isFutureDate(job.scheduledAt)) return 'SCHEDULED';
  return 'VISIBLE_NOW';
}

interface JobFormDrawerProps {
  editingJob: JobPosting | null;
  onClose: () => void;
  onSaved: () => void;
}

export function JobFormDrawer({ editingJob, onClose, onSaved }: JobFormDrawerProps) {
  const { user } = useAdminSession();
  const isAdmin = user.role === 'ADMIN';
  const isLockedForEditor =
    !isAdmin &&
    Boolean(
      editingJob &&
        (editingJob.status === 'PUBLISHED' ||
          (editingJob.createdById && editingJob.createdById !== user.id))
    );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [titleVi, setTitleVi] = useState(editingJob?.titleVi ?? '');
  const [titleEn, setTitleEn] = useState(editingJob?.titleEn ?? '');
  const [departmentVi, setDepartmentVi] = useState(editingJob?.departmentVi ?? '');
  const [departmentEn, setDepartmentEn] = useState(editingJob?.departmentEn ?? '');
  const [employmentType, setEmploymentType] = useState<JobEmploymentType>(
    editingJob?.employmentType ?? 'FULL_TIME'
  );
  const [locationVi, setLocationVi] = useState(
    editingJob?.locationVi ?? 'Khu đô thị Hưng Phú, TP. Bến Tre'
  );
  const [locationEn, setLocationEn] = useState(
    editingJob?.locationEn ?? 'Hung Phu Urban Area, Ben Tre City'
  );
  const [salaryRangeVi, setSalaryRangeVi] = useState(editingJob?.salaryRangeVi ?? '');
  const [salaryRangeEn, setSalaryRangeEn] = useState(editingJob?.salaryRangeEn ?? '');
  const [quantity, setQuantity] = useState(String(editingJob?.quantity ?? 1));
  const [deadlineLocal, setDeadlineLocal] = useState(
    toVnDatetimeLocal(editingJob?.deadline ?? null)
  );
  const [summaryVi, setSummaryVi] = useState(editingJob?.summaryVi ?? '');
  const [summaryEn, setSummaryEn] = useState(editingJob?.summaryEn ?? '');
  const [descriptionVi, setDescriptionVi] = useState(editingJob?.descriptionVi ?? '');
  const [descriptionEn, setDescriptionEn] = useState(editingJob?.descriptionEn ?? '');
  const [requirementsVi, setRequirementsVi] = useState(editingJob?.requirementsVi ?? '');
  const [requirementsEn, setRequirementsEn] = useState(editingJob?.requirementsEn ?? '');
  const [benefitsVi, setBenefitsVi] = useState(editingJob?.benefitsVi ?? '');
  const [benefitsEn, setBenefitsEn] = useState(editingJob?.benefitsEn ?? '');
  const [thumbnailUrl, setThumbnailUrl] = useState(editingJob?.thumbnailUrl ?? '');
  const [visibilityMode, setVisibilityMode] = useState<VisibilityMode>(() =>
    resolveInitialJobMode(editingJob)
  );
  const [scheduledLocal, setScheduledLocal] = useState(() =>
    toVnDatetimeLocal(editingJob?.scheduledAt ?? null)
  );

  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  async function handleImageUpload(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    setUploadingImage(true);
    try {
      const url = await uploadSingleImage(file, { folder: 'hungphu/careers' });
      setThumbnailUrl(url);
      toast.success('Đã tải ảnh vị trí lên Cloudinary.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Tải ảnh thất bại.');
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    if (isLockedForEditor) {
      return;
    }

    const submitterAction =
      ((event.nativeEvent as SubmitEvent | undefined)?.submitter as HTMLButtonElement | null)
        ?.value ?? 'default';

    const deadlineIso = deadlineLocal ? fromVnDatetimeLocalToIso(deadlineLocal) : null;
    if (deadlineLocal && !deadlineIso) {
      setErrorMessage('Thời hạn nộp hồ sơ không hợp lệ.');
      return;
    }

    let targetStatus: 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' = 'PUBLISHED';
    let isActive = true;
    let scheduledAtIso: string | null = null;

    if (!isAdmin) {
      targetStatus = submitterAction === 'submit_review' ? 'PENDING_REVIEW' : 'DRAFT';
      isActive = true;
      if (scheduledLocal.trim()) {
        const converted = fromVnDatetimeLocalToIso(scheduledLocal);
        if (!converted) {
          setErrorMessage('Thời gian đề xuất đăng không hợp lệ.');
          return;
        }
        if (new Date(converted).getTime() <= Date.now()) {
          setErrorMessage('Thời điểm đề xuất đăng phải nằm ở tương lai.');
          return;
        }
        scheduledAtIso = converted;
      }
    } else if (visibilityMode === 'DRAFT') {
      targetStatus = 'DRAFT';
      isActive = true;
    } else if (visibilityMode === 'HIDDEN') {
      targetStatus = 'PUBLISHED';
      isActive = false;
    } else if (visibilityMode === 'SCHEDULED') {
      const converted = fromVnDatetimeLocalToIso(scheduledLocal);
      if (!converted) {
        setErrorMessage('Vui lòng chọn ngày giờ hẹn đăng theo giờ Việt Nam (UTC+7).');
        return;
      }
      if (new Date(converted).getTime() <= Date.now()) {
        setErrorMessage('Thời điểm hẹn đăng phải nằm ở tương lai.');
        return;
      }
      targetStatus = 'PUBLISHED';
      isActive = true;
      scheduledAtIso = converted;
    }

    const payload = {
      titleVi,
      titleEn,
      departmentVi,
      departmentEn,
      employmentType,
      locationVi,
      locationEn,
      salaryRangeVi: salaryRangeVi.trim() || null,
      salaryRangeEn: salaryRangeEn.trim() || null,
      quantity: Number.parseInt(quantity, 10) || 1,
      deadline: deadlineIso,
      summaryVi,
      summaryEn,
      descriptionVi,
      descriptionEn,
      requirementsVi,
      requirementsEn,
      benefitsVi,
      benefitsEn,
      thumbnailUrl: thumbnailUrl.trim() || null,
      ...(isAdmin || !editingJob ? { isActive } : {}),
      status: targetStatus,
      scheduledAt: scheduledAtIso,
    };

    const schema = editingJob ? UpdateJobPostingRequestSchema : CreateJobPostingRequestSchema;
    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setErrorMessage(issue?.message || 'Vui lòng kiểm tra lại các trường thông tin.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingJob) {
        await apiFetch<JobPosting>(`/admin/careers/jobs/${editingJob.id}`, {
          method: 'PATCH',
          body: JSON.stringify(parsed.data),
        });
        toast.success(
          targetStatus === 'PENDING_REVIEW'
            ? 'Đã gửi tin tuyển dụng chờ Quản lý duyệt.'
            : targetStatus === 'DRAFT'
              ? 'Đã lưu nháp tin tuyển dụng.'
              : 'Đã cập nhật vị trí tuyển dụng.'
        );
      } else {
        await apiFetch<JobPosting>('/admin/careers/jobs', {
          method: 'POST',
          body: JSON.stringify(parsed.data),
        });
        toast.success(
          targetStatus === 'PENDING_REVIEW'
            ? 'Đã gửi tin tuyển dụng chờ Quản lý duyệt.'
            : targetStatus === 'DRAFT'
              ? 'Đã lưu nháp tin tuyển dụng.'
              : 'Đã thêm vị trí tuyển dụng mới.'
        );
      }
      onSaved();
      onClose();
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Không thể lưu vị trí tuyển dụng lúc này.';
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="job-form-title"
        onClick={(event) => event.stopPropagation()}
        className="flex h-full w-full max-w-3xl flex-col border-l border-brand-primary/15 bg-surface shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-brand-primary/12 bg-surface-soft/70 px-6 py-4">
          <div>
            <h2 id="job-form-title" className="text-lg font-bold text-brand-primary">
              {editingJob ? 'Chỉnh sửa vị trí tuyển dụng' : 'Thêm vị trí tuyển dụng mới'}
            </h2>
            <p className="text-xs text-text-main/75">
              Nhập đầy đủ song ngữ Việt – Anh để hiển thị trên /vi/tuyen-dung và /en/careers.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng biểu mẫu"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-brand-primary/15 bg-surface text-text-main hover:bg-surface-soft"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto p-6">
          {editingJob ? (
            <WorkflowAlertBanner
              status={editingJob.status}
              rejectionReason={editingJob.rejectionReason}
              autoReturnedReason={editingJob.autoReturnedReason}
              reviewExpiresAt={editingJob.reviewExpiresAt}
              proposedAt={editingJob.scheduledAt}
            />
          ) : null}

          {isLockedForEditor ? (
            <div
              role="alert"
              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950"
            >
              Chỉ Quản lý (ADMIN) mới có quyền chỉnh sửa tin tuyển dụng đã xuất bản hoặc do người khác tạo.
            </div>
          ) : null}

          {errorMessage ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {errorMessage}
            </div>
          ) : null}

          <div className="rounded-xl border border-brand-primary/15 bg-surface-soft/45 p-4">
            <p className="text-sm font-semibold text-brand-primary">Ảnh đính kèm vị trí</p>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <div className="flex h-24 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-brand-primary/15 bg-surface">
                {thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={thumbnailUrl}
                    alt={titleVi || 'Job thumbnail'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImageIcon className="h-6 w-6 text-text-main/35" aria-hidden="true" />
                )}
              </div>

              <div className="flex flex-1 flex-wrap items-center gap-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="sr-only"
                />
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-brand-primary/25 bg-surface px-4 text-sm font-semibold text-brand-primary hover:bg-surface-soft disabled:opacity-60"
                >
                  {uploadingImage ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Upload className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{uploadingImage ? 'Đang tải...' : 'Tải ảnh lên'}</span>
                </button>

                {thumbnailUrl ? (
                  <button
                    type="button"
                    onClick={() => setThumbnailUrl('')}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-surface px-3.5 text-sm font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>Gỡ ảnh</span>
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-text-main">
                Chức danh (Tiếng Việt) *
              </label>
              <input
                type="text"
                required
                value={titleVi}
                onChange={(e) => setTitleVi(e.target.value)}
                placeholder="Nhân viên Pha chế (Barista)"
                className="mt-1 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main">
                Chức danh (Tiếng Anh) *
              </label>
              <input
                type="text"
                required
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="Barista / Cafe Crew"
                className="mt-1 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-text-main">
                Bộ phận / Đơn vị (VI) *
              </label>
              <input
                type="text"
                required
                value={departmentVi}
                onChange={(e) => setDepartmentVi(e.target.value)}
                placeholder="Cà phê Lomora"
                className="mt-1 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main">
                Bộ phận / Đơn vị (EN) *
              </label>
              <input
                type="text"
                required
                value={departmentEn}
                onChange={(e) => setDepartmentEn(e.target.value)}
                placeholder="Lomora Coffee"
                className="mt-1 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-text-main">Hình thức *</label>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value as JobEmploymentType)}
                className="mt-1 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm"
              >
                <option value="FULL_TIME">Toàn thời gian</option>
                <option value="PART_TIME">Bán thời gian</option>
                <option value="INTERNSHIP">Thực tập</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main">Số lượng *</label>
              <input
                type="number"
                min={1}
                max={99}
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main">
                Hạn nộp (giờ VN)
              </label>
              <input
                type="datetime-local"
                value={deadlineLocal}
                onChange={(e) => setDeadlineLocal(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-text-main">Địa điểm (VI) *</label>
              <input
                type="text"
                required
                value={locationVi}
                onChange={(e) => setLocationVi(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main">Địa điểm (EN) *</label>
              <input
                type="text"
                required
                value={locationEn}
                onChange={(e) => setLocationEn(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-text-main">Mức lương (VI)</label>
              <input
                type="text"
                value={salaryRangeVi}
                onChange={(e) => setSalaryRangeVi(e.target.value)}
                placeholder="6 – 9 triệu + thưởng ca"
                className="mt-1 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main">Mức lương (EN)</label>
              <input
                type="text"
                value={salaryRangeEn}
                onChange={(e) => setSalaryRangeEn(e.target.value)}
                placeholder="6 – 9M VND + shift bonus"
                className="mt-1 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-text-main">Tóm tắt (VI) *</label>
              <textarea
                rows={2}
                required
                value={summaryVi}
                onChange={(e) => setSummaryVi(e.target.value)}
                className="mt-1 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main">Tóm tắt (EN) *</label>
              <textarea
                rows={2}
                required
                value={summaryEn}
                onChange={(e) => setSummaryEn(e.target.value)}
                className="mt-1 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-text-main">
                Mô tả công việc (VI) *
              </label>
              <textarea
                rows={4}
                required
                value={descriptionVi}
                onChange={(e) => setDescriptionVi(e.target.value)}
                className="mt-1 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main">
                Mô tả công việc (EN) *
              </label>
              <textarea
                rows={4}
                required
                value={descriptionEn}
                onChange={(e) => setDescriptionEn(e.target.value)}
                className="mt-1 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-text-main">
                Yêu cầu ứng viên (VI) *
              </label>
              <textarea
                rows={4}
                required
                value={requirementsVi}
                onChange={(e) => setRequirementsVi(e.target.value)}
                className="mt-1 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main">
                Yêu cầu ứng viên (EN) *
              </label>
              <textarea
                rows={4}
                required
                value={requirementsEn}
                onChange={(e) => setRequirementsEn(e.target.value)}
                className="mt-1 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-text-main">Quyền lợi (VI) *</label>
              <textarea
                rows={3}
                required
                value={benefitsVi}
                onChange={(e) => setBenefitsVi(e.target.value)}
                className="mt-1 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-main">Quyền lợi (EN) *</label>
              <textarea
                rows={3}
                required
                value={benefitsEn}
                onChange={(e) => setBenefitsEn(e.target.value)}
                className="mt-1 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          {isAdmin ? (
            <div className="space-y-3 rounded-xl border border-brand-primary/15 bg-surface-soft/50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-primary">
                Trạng thái &amp; Lịch đăng (UTC+7)
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setVisibilityMode('VISIBLE_NOW')}
                  className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 text-xs font-semibold ${
                    visibilityMode === 'VISIBLE_NOW'
                      ? 'border-brand-primary bg-brand-primary text-white'
                      : 'border-brand-primary/20 bg-surface text-text-main hover:bg-surface-soft'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Xuất bản &amp; Mở tuyển</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisibilityMode('SCHEDULED')}
                  className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 text-xs font-semibold ${
                    visibilityMode === 'SCHEDULED'
                      ? 'border-brand-primary bg-brand-primary text-white'
                      : 'border-brand-primary/20 bg-surface text-text-main hover:bg-surface-soft'
                  }`}
                >
                  <CalendarClock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Hẹn giờ mở tuyển</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisibilityMode('HIDDEN')}
                  className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 text-xs font-semibold ${
                    visibilityMode === 'HIDDEN'
                      ? 'border-brand-primary bg-brand-primary text-white'
                      : 'border-brand-primary/20 bg-surface text-text-main hover:bg-surface-soft'
                  }`}
                >
                  <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Xuất bản (Tạm ẩn)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisibilityMode('DRAFT')}
                  className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 text-xs font-semibold ${
                    visibilityMode === 'DRAFT'
                      ? 'border-brand-primary bg-brand-primary text-white'
                      : 'border-brand-primary/20 bg-surface text-text-main hover:bg-surface-soft'
                  }`}
                >
                  <Save className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Lưu nháp</span>
                </button>
              </div>
              {visibilityMode === 'SCHEDULED' ? (
                <div>
                  <label
                    htmlFor="job-scheduled-at"
                    className="mb-1 block text-xs font-medium text-text-main"
                  >
                    Thời điểm tự động đăng (UTC+7)
                  </label>
                  <input
                    id="job-scheduled-at"
                    type="datetime-local"
                    value={scheduledLocal}
                    onChange={(e) => setScheduledLocal(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm"
                  />
                </div>
              ) : null}
            </div>
          ) : (
            <div className="space-y-2 rounded-xl border border-brand-primary/15 bg-surface-soft/50 p-4">
              <label
                htmlFor="job-scheduled-at"
                className="flex items-center gap-1.5 text-xs font-semibold text-brand-primary"
              >
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
                <span>Đề xuất giờ đăng dự kiến (Tùy chọn — UTC+7)</span>
              </label>
              <input
                id="job-scheduled-at"
                type="datetime-local"
                disabled={isLockedForEditor}
                value={scheduledLocal}
                onChange={(e) => setScheduledLocal(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm disabled:opacity-60"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-brand-primary/12 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-brand-primary/20 bg-surface px-5 text-sm font-semibold text-text-main hover:bg-surface-soft"
            >
              Hủy
            </button>
            {isAdmin ? (
              <button
                type="submit"
                disabled={submitting || uploadingImage}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-brand-primary px-6 text-sm font-semibold text-white shadow-sm hover:bg-brand-primary/90 disabled:opacity-60"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                <span>{editingJob ? 'Lưu thay đổi' : 'Tạo vị trí'}</span>
              </button>
            ) : !isLockedForEditor ? (
              <>
                <button
                  type="submit"
                  name="intent"
                  value="draft"
                  disabled={submitting || uploadingImage}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-brand-primary/25 bg-surface px-4 text-sm font-semibold text-brand-primary hover:bg-surface-soft disabled:opacity-60"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>Lưu nháp</span>
                </button>
                <button
                  type="submit"
                  name="intent"
                  value="submit_review"
                  disabled={submitting || uploadingImage}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-brand-primary px-6 text-sm font-semibold text-white shadow-sm hover:bg-brand-primary/90 disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>Gửi chờ duyệt</span>
                </button>
              </>
            ) : null}
          </div>
        </form>
      </div>
    </div>
  );
}
