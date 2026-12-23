'use client';

import {
  CalendarClock,
  CheckCircle2,
  Globe,
  ImagePlus,
  Link2,
  Loader2,
  Lock,
  Save,
  Send,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ChangeEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  type AuthUser,
  type BrandOption,
  CreatePostRequestSchema,
  type PostStatus,
  type PostWithRelations,
  UpdatePostRequestSchema,
  slugifyVietnamese,
} from '@hungphu/shared';
import { WorkflowAlertBanner } from '@/components/workflow/workflow-ui';
import { ApiError, apiFetch } from '@/lib/api-client';
import { uploadSingleImage } from '@/lib/cloudinary-upload';
import { fromVnDatetimeLocalToIso, isFutureDate, toVnDatetimeLocal } from '@/lib/vn-datetime';

interface PostFormProps {
  mode: 'create' | 'edit';
  actor: AuthUser;
  initialData?: PostWithRelations;
}

export function PostForm({ mode, actor, initialData }: PostFormProps) {
  const router = useRouter();
  const isAdmin = actor.role === 'ADMIN';
  const editingDraftSource =
    mode === 'edit' && !isAdmin && initialData?.draft ? initialData.draft : initialData;

  const [brands, setBrands] = useState<BrandOption[]>([]);
  const [titleVi, setTitleVi] = useState(editingDraftSource?.titleVi ?? '');
  const [titleEn, setTitleEn] = useState(editingDraftSource?.titleEn ?? '');
  const [slug, setSlug] = useState(initialData?.slug ?? '');
  const [excerptVi, setExcerptVi] = useState(editingDraftSource?.excerptVi ?? '');
  const [excerptEn, setExcerptEn] = useState(editingDraftSource?.excerptEn ?? '');
  const [contentVi, setContentVi] = useState(editingDraftSource?.contentVi ?? '');
  const [contentEn, setContentEn] = useState(editingDraftSource?.contentEn ?? '');
  const [thumbnailUrl, setThumbnailUrl] = useState(editingDraftSource?.thumbnailUrl ?? '');
  const [brandId, setBrandId] = useState(editingDraftSource?.brandId ?? '');
  const [scheduledLocal, setScheduledLocal] = useState(() =>
    toVnDatetimeLocal(editingDraftSource?.scheduledAt ?? initialData?.scheduledAt)
  );
  const [showManualUrl, setShowManualUrl] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingAction, setSavingAction] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [versionConflict, setVersionConflict] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadBrands(): Promise<void> {
      try {
        const list = await apiFetch<BrandOption[]>('/admin/brands');
        if (active) {
          setBrands(list);
        }
      } catch {
        // Không chặn form nếu chưa tải được danh sách hệ sinh thái
      }
    }
    void loadBrands();
    return () => {
      active = false;
    };
  }, []);

  function handleTitleViChange(value: string): void {
    setTitleVi(value);
    if (mode === 'create') {
      setSlug(slugifyVietnamese(value));
    }
  }

  async function handleCoverUpload(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setUploadingImage(true);
    try {
      const uploadedUrl = await uploadSingleImage(file, { folder: 'hungphu/posts' });
      setThumbnailUrl(uploadedUrl);
      toast.success('Đã tối ưu và tải ảnh bìa bài viết lên Cloudinary.');
    } catch (error) {
      if (error instanceof ApiError && error.status === 503) {
        setShowManualUrl(true);
        toast.error('Cloudinary chưa được cấu hình. Bạn có thể nhập URL ảnh thủ công bên dưới.');
      } else {
        toast.error(error instanceof Error ? error.message : 'Tải ảnh thất bại.');
      }
    } finally {
      setUploadingImage(false);
      event.target.value = '';
    }
  }

  async function submitWithIntent(
    targetStatus: PostStatus,
    useSchedule: boolean,
    actionKey: string
  ): Promise<void> {
    setErrorMessage(null);
    setVersionConflict(false);

    let scheduledIso: string | null | undefined = undefined;
    const trimmedSchedule = scheduledLocal.trim();
    if (useSchedule) {
      const converted = fromVnDatetimeLocalToIso(trimmedSchedule);
      if (!converted) {
        setErrorMessage('Vui lòng chọn ngày giờ đặt lịch theo giờ Việt Nam (UTC+7).');
        return;
      }
      if (new Date(converted).getTime() <= Date.now()) {
        setErrorMessage('Thời gian đặt lịch phải ở trong tương lai.');
        return;
      }
      scheduledIso = converted;
    } else if (actionKey === 'publish') {
      scheduledIso = null;
    } else if (trimmedSchedule.length > 0) {
      const converted = fromVnDatetimeLocalToIso(trimmedSchedule);
      if (!converted) {
        setErrorMessage('Thời gian đề xuất xuất bản không hợp lệ.');
        return;
      }
      if (new Date(converted).getTime() <= Date.now()) {
        setErrorMessage('Thời gian đề xuất xuất bản phải ở trong tương lai.');
        return;
      }
      scheduledIso = converted;
    } else if (mode === 'edit' && (editingDraftSource?.scheduledAt ?? initialData?.scheduledAt)) {
      scheduledIso = null;
    }

    const contentFields = {
      titleVi: titleVi.trim(),
      titleEn: titleEn.trim(),
      excerptVi: excerptVi.trim() || null,
      excerptEn: excerptEn.trim() || null,
      contentVi: contentVi.trim(),
      contentEn: contentEn.trim(),
      thumbnailUrl: thumbnailUrl.trim() || null,
      brandId: brandId.trim() || null,
    };

    if (mode === 'create') {
      const createPayload = {
        slug: slugifyVietnamese(titleVi.trim()) || slug.trim(),
        ...contentFields,
        status: targetStatus,
        ...(scheduledIso !== undefined ? { scheduledAt: scheduledIso } : {}),
      };
      const parsed = CreatePostRequestSchema.safeParse(createPayload);
      if (!parsed.success) {
        setErrorMessage(parsed.error.issues[0]?.message ?? 'Dữ liệu bài viết không hợp lệ.');
        return;
      }
      setSavingAction(actionKey);
      try {
        await apiFetch<PostWithRelations>('/admin/posts', {
          method: 'POST',
          body: JSON.stringify(parsed.data),
        });
        toast.success(
          targetStatus === 'PENDING_REVIEW'
            ? scheduledIso
              ? 'Đã gửi bài viết kèm đề xuất lịch đăng chờ Quản lý duyệt.'
              : 'Đã gửi bài viết chờ Quản lý duyệt.'
            : useSchedule
              ? 'Đã đặt lịch xuất bản bài viết.'
              : targetStatus === 'PUBLISHED'
                ? 'Đã xuất bản bài viết.'
                : 'Đã lưu bản nháp bài viết.'
        );
        router.push('/posts');
      } catch (error) {
        const message = error instanceof ApiError ? error.message : 'Không thể lưu bài viết.';
        setErrorMessage(message);
        toast.error(message);
      } finally {
        setSavingAction(null);
      }
      return;
    }

    if (!initialData) {
      return;
    }

    const updatePayload = {
      version: initialData.version,
      ...(initialData.draft ? { draftVersion: initialData.draft.version } : {}),
      ...contentFields,
      ...(scheduledIso !== undefined ? { scheduledAt: scheduledIso } : {}),
    };

    const parsed = UpdatePostRequestSchema.safeParse(updatePayload);
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? 'Dữ liệu bài viết không hợp lệ.');
      return;
    }

    setSavingAction(actionKey);
    try {
      await apiFetch<PostWithRelations>(`/admin/posts/${initialData.id}`, {
        method: 'PATCH',
        body: JSON.stringify(parsed.data),
      });

      if (actionKey === 'submit') {
        await apiFetch<PostWithRelations>(`/admin/posts/${initialData.id}/submit-review`, {
          method: 'POST',
          body: JSON.stringify(scheduledIso !== undefined ? { scheduledAt: scheduledIso } : {}),
        });
        toast.success(
          scheduledIso
            ? 'Đã lưu thay đổi và gửi duyệt kèm lịch đề xuất.'
            : 'Đã lưu thay đổi và gửi Quản lý duyệt.'
        );
      } else if (isAdmin && actionKey === 'schedule') {
        await apiFetch<PostWithRelations>(`/admin/posts/${initialData.id}/review`, {
          method: 'POST',
          body: JSON.stringify({ action: 'SCHEDULE', scheduledAt: scheduledIso }),
        });
        toast.success('Đã lưu thay đổi và đặt lịch xuất bản.');
      } else if (isAdmin && actionKey === 'publish') {
        await apiFetch<PostWithRelations>(`/admin/posts/${initialData.id}/review`, {
          method: 'POST',
          body: JSON.stringify({ action: 'PUBLISH_NOW' }),
        });
        toast.success('Đã lưu thay đổi và xuất bản bài viết.');
      } else {
        toast.success(
          !isAdmin && (initialData.status === 'PUBLISHED' || initialData.draft)
            ? 'Đã lưu bản sửa nháp song song.'
            : 'Đã cập nhật bài viết.'
        );
      }

      router.push('/posts');
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setVersionConflict(true);
      }
      const message = error instanceof ApiError ? error.message : 'Không thể cập nhật bài viết.';
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setSavingAction(null);
    }
  }

  const workflowSource = editingDraftSource ?? initialData;

  return (
    <div className="space-y-6 rounded-2xl border border-brand-primary/12 bg-surface p-5 shadow-sm sm:p-6">
      {mode === 'edit' && workflowSource ? (
        <WorkflowAlertBanner
          status={workflowSource.status}
          rejectionReason={workflowSource.rejectionReason}
          autoReturnedReason={workflowSource.autoReturnedReason}
          reviewExpiresAt={workflowSource.reviewExpiresAt}
          proposedAt={workflowSource.scheduledAt}
        />
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Cột trái: Ảnh bìa + Hệ sinh thái + Lên lịch */}
        <div className="space-y-4 lg:col-span-5">
          <div>
            <p className="text-sm font-semibold text-brand-primary">Ảnh bìa bài viết (16:9)</p>
            <p className="mt-0.5 text-xs text-text-main/70">
              Hiển thị trên thẻ tin tức và phần đầu trang chi tiết bài viết.
            </p>
          </div>

          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-brand-primary/15 bg-surface-soft">
            {thumbnailUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={thumbnailUrl}
                alt={titleVi || 'Ảnh bìa bài viết'}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-xs text-text-main/60">
                <ImagePlus className="h-8 w-8 text-brand-primary/40" aria-hidden="true" />
                <span>Chưa có ảnh bìa</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-brand-primary/25 bg-surface px-4 text-sm font-medium text-brand-primary transition-colors hover:bg-surface-soft">
              {uploadingImage ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{uploadingImage ? 'Đang tải...' : 'Tải ảnh bìa'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(event) => void handleCoverUpload(event)}
                disabled={uploadingImage}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              onClick={() => setShowManualUrl((prev) => !prev)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-brand-secondary hover:bg-surface-soft"
            >
              <Link2 className="h-4 w-4" aria-hidden="true" />
              <span>{showManualUrl ? 'Ẩn ô URL' : 'Nhập URL thủ công'}</span>
            </button>
          </div>

          {showManualUrl ? (
            <div>
              <label htmlFor="post-thumbnail-url" className="mb-1 block text-xs font-medium text-text-main">
                URL ảnh bìa
              </label>
              <input
                id="post-thumbnail-url"
                type="url"
                value={thumbnailUrl}
                onChange={(event) => setThumbnailUrl(event.target.value)}
                placeholder="https://res.cloudinary.com/..."
                className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>
          ) : null}

          <div>
            <label htmlFor="post-brand" className="mb-1 block text-sm font-medium text-text-main">
              Gắn với Hệ sinh thái (tùy chọn)
            </label>
            <select
              id="post-brand"
              value={brandId}
              onChange={(event) => setBrandId(event.target.value)}
              className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
            >
              <option value="">Tin chung Hệ sinh thái Hưng Phú</option>
              {brands.map((b) => {
                const statusSuffix = !b.isActive
                  ? ' (Đang ẩn)'
                  : isFutureDate(b.scheduledAt)
                    ? ' (Hẹn giờ)'
                    : '';
                return (
                  <option key={b.id} value={b.id}>
                    {b.nameVi}
                    {statusSuffix}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="rounded-xl border border-brand-primary/15 bg-surface-soft/70 p-4">
            <label
              htmlFor="post-scheduled-at"
              className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-brand-primary"
            >
              <CalendarClock className="h-4 w-4" aria-hidden="true" />
              <span>
                {isAdmin
                  ? 'Hẹn giờ tự động đăng bài (Giờ Việt Nam — UTC+7)'
                  : 'Đề xuất giờ đăng dự kiến (Chờ Quản lý duyệt — UTC+7)'}
              </span>
            </label>
            <input
              id="post-scheduled-at"
              type="datetime-local"
              value={scheduledLocal}
              onChange={(event) => setScheduledLocal(event.target.value)}
              className="min-h-11 w-full cursor-pointer rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
            />
            <p className="mt-1.5 text-xs text-text-main/70">
              {isAdmin
                ? 'Chọn thời điểm tương lai rồi bấm nút "Lên lịch xuất bản" bên dưới. Bài sẽ tự động hiển thị đúng giờ trên trang Tin tức.'
                : 'Tùy chọn: gợi ý thời điểm xuất bản để Quản lý cân nhắc khi duyệt. Nếu quá giờ đề xuất hoặc quá 72 giờ chưa duyệt, hệ thống tự trả về Nháp.'}
            </p>
          </div>
        </div>

        {/* Cột phải: Nội dung song ngữ */}
        <div className="space-y-4 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="post-title-vi" className="mb-1 block text-sm font-medium text-text-main">
                Tiêu đề tiếng Việt <span className="text-red-600">*</span>
              </label>
              <input
                id="post-title-vi"
                type="text"
                required
                value={titleVi}
                onChange={(event) => handleTitleViChange(event.target.value)}
                placeholder="VD: Khai trương không gian mới tại Cà phê Lomora"
                className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="post-title-en" className="mb-1 block text-sm font-medium text-text-main">
                Tiêu đề tiếng Anh <span className="text-red-600">*</span>
              </label>
              <input
                id="post-title-en"
                type="text"
                required
                value={titleEn}
                onChange={(event) => setTitleEn(event.target.value)}
                placeholder="VD: Grand opening of the new Lomora Coffee space"
                className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="post-slug" className="text-sm font-medium text-text-main">
                Đường dẫn (Slug tự sinh)
              </label>
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-soft px-2.5 py-0.5 text-xs font-medium text-text-main/70">
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span>Tự động theo tiêu đề tiếng Việt</span>
              </span>
            </div>

            <input
              id="post-slug"
              type="text"
              readOnly
              value={slug}
              placeholder="tu-dong-sinh-tu-tieu-de-tieng-viet"
              className="min-h-11 w-full cursor-not-allowed rounded-xl border border-brand-primary/15 bg-surface-soft/80 px-3.5 font-mono text-sm text-text-main/80 focus:outline-none"
            />

            <div className="rounded-xl border border-brand-primary/12 bg-surface-soft/60 px-3.5 py-2.5 text-xs">
              <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-brand-primary">
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Đường dẫn công khai tự sinh (Việt – Anh):</span>
              </p>
              <div className="space-y-1 font-mono text-[12px] text-text-main/80">
                <p className="truncate">
                  <span className="font-sans font-semibold text-brand-primary">VI:</span>{' '}
                  /vi/tin-tuc/{slug || 'tieu-de-bai-viet'}
                </p>
                <p className="truncate">
                  <span className="font-sans font-semibold text-brand-secondary">EN:</span>{' '}
                  /en/news/{slug || 'tieu-de-bai-viet'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="post-excerpt-vi" className="mb-1 block text-sm font-medium text-text-main">
                Tóm tắt tiếng Việt
              </label>
              <textarea
                id="post-excerpt-vi"
                rows={2}
                value={excerptVi}
                onChange={(event) => setExcerptVi(event.target.value)}
                placeholder="Đoạn mô tả ngắn hiển thị ngoài danh sách tin..."
                className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="post-excerpt-en" className="mb-1 block text-sm font-medium text-text-main">
                Tóm tắt tiếng Anh
              </label>
              <textarea
                id="post-excerpt-en"
                rows={2}
                value={excerptEn}
                onChange={(event) => setExcerptEn(event.target.value)}
                placeholder="Short summary for the news listing..."
                className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="post-content-vi" className="mb-1 block text-sm font-medium text-text-main">
              Nội dung tiếng Việt <span className="text-red-600">*</span>
            </label>
            <textarea
              id="post-content-vi"
              rows={6}
              required
              value={contentVi}
              onChange={(event) => setContentVi(event.target.value)}
              placeholder="Nhập nội dung đầy đủ của bài viết bằng tiếng Việt..."
              className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3.5 text-sm leading-relaxed text-text-main focus:border-brand-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="post-content-en" className="mb-1 block text-sm font-medium text-text-main">
              Nội dung tiếng Anh <span className="text-red-600">*</span>
            </label>
            <textarea
              id="post-content-en"
              rows={6}
              required
              value={contentEn}
              onChange={(event) => setContentEn(event.target.value)}
              placeholder="Write the full article content in English..."
              className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3.5 text-sm leading-relaxed text-text-main focus:border-brand-primary focus:outline-none"
            />
          </div>
        </div>
      </div>

      {mode === 'edit' && !isAdmin && (initialData?.status === 'PUBLISHED' || initialData?.draft) ? (
        <div
          role="status"
          className="rounded-xl border border-brand-secondary/25 bg-blue-50/70 px-4 py-3 text-xs leading-relaxed text-brand-secondary"
        >
          Bài viết đã xuất bản. Thay đổi của bạn được lưu thành bản sửa nháp riêng để Quản lý duyệt, không làm gián đoạn nội dung đang hiển thị trên website.
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{errorMessage}</span>
          {versionConflict ? (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-9 cursor-pointer items-center rounded-lg bg-red-700 px-3 text-xs font-semibold text-white hover:bg-red-800"
            >
              Tải lại bài viết
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-brand-primary/10 pt-4">
        <Link
          href="/posts"
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-brand-primary/20 px-4 text-sm font-medium text-text-main hover:bg-surface-soft"
        >
          Quay lại
        </Link>

        <button
          type="button"
          disabled={savingAction !== null || uploadingImage}
          onClick={() => void submitWithIntent('DRAFT', false, 'draft')}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-brand-primary/25 bg-surface px-4 text-sm font-semibold text-brand-primary hover:bg-surface-soft disabled:opacity-50"
        >
          {savingAction === 'draft' ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          <span>Lưu nháp</span>
        </button>

        {isAdmin ? (
          <>
            <button
              type="button"
              disabled={savingAction !== null || uploadingImage}
              onClick={() => void submitWithIntent('PUBLISHED', true, 'schedule')}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-secondary px-4 text-sm font-semibold text-white hover:bg-brand-secondary/90 disabled:opacity-50"
            >
              {savingAction === 'schedule' ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Lên lịch xuất bản</span>
            </button>

            <button
              type="button"
              disabled={savingAction !== null || uploadingImage}
              onClick={() => void submitWithIntent('PUBLISHED', false, 'publish')}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white hover:bg-brand-primary/90 disabled:opacity-50"
            >
              {savingAction === 'publish' ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Xuất bản ngay</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={savingAction !== null || uploadingImage}
            onClick={() => void submitWithIntent('PENDING_REVIEW', false, 'submit')}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white hover:bg-brand-primary/90 disabled:opacity-50"
          >
            {savingAction === 'submit' ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Gửi chờ duyệt</span>
          </button>
        )}
      </div>
    </div>
  );
}
