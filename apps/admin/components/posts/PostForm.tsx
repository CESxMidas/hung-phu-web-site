'use client';

import {
  CalendarClock,
  CheckCircle2,
  ImagePlus,
  Link2,
  Loader2,
  Lock,
  Save,
  Send,
  Unlock,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ChangeEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  type AuthUser,
  type Brand,
  CreatePostRequestSchema,
  type PostStatus,
  type PostWithRelations,
  UpdatePostRequestSchema,
  slugifyVietnamese,
} from '@hungphu/shared';
import { ApiError, apiFetch } from '@/lib/api-client';

interface UploadSignatureResponse {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
}

interface PostFormProps {
  mode: 'create' | 'edit';
  actor: AuthUser;
  initialData?: PostWithRelations;
}

function toDatetimeLocalValue(iso: string | null | undefined): string {
  if (!iso) {
    return '';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function PostForm({ mode, actor, initialData }: PostFormProps) {
  const router = useRouter();
  const isAdmin = actor.role === 'ADMIN';

  const [brands, setBrands] = useState<Brand[]>([]);
  const [titleVi, setTitleVi] = useState(initialData?.titleVi ?? '');
  const [titleEn, setTitleEn] = useState(initialData?.titleEn ?? '');
  const [slug, setSlug] = useState(initialData?.slug ?? '');
  const [slugLocked, setSlugLocked] = useState(mode === 'edit');
  const [excerptVi, setExcerptVi] = useState(initialData?.excerptVi ?? '');
  const [excerptEn, setExcerptEn] = useState(initialData?.excerptEn ?? '');
  const [contentVi, setContentVi] = useState(initialData?.contentVi ?? '');
  const [contentEn, setContentEn] = useState(initialData?.contentEn ?? '');
  const [thumbnailUrl, setThumbnailUrl] = useState(initialData?.thumbnailUrl ?? '');
  const [brandId, setBrandId] = useState(initialData?.brandId ?? '');
  const [scheduledLocal, setScheduledLocal] = useState(
    toDatetimeLocalValue(initialData?.scheduledAt)
  );
  const [showManualUrl, setShowManualUrl] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingAction, setSavingAction] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadBrands(): Promise<void> {
      try {
        const list = await apiFetch<Brand[]>('/brands');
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
    if (!slugLocked) {
      setSlug(slugifyVietnamese(value));
    }
  }

  async function handleCoverUpload(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    if (!file.type.startsWith('image/')) {
      toast.error('Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Ảnh vượt quá dung lượng tối đa 5MB.');
      return;
    }

    setUploadingImage(true);
    try {
      const sig = await apiFetch<UploadSignatureResponse>('/media/upload-signature', {
        method: 'POST',
        body: JSON.stringify({ folder: 'hungphu/posts' }),
      });

      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', sig.apiKey);
      formData.append('timestamp', String(sig.timestamp));
      formData.append('signature', sig.signature);
      formData.append('folder', sig.folder);

      const uploadResponse = await fetch(
        `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
        { method: 'POST', body: formData }
      );
      if (!uploadResponse.ok) {
        throw new Error('Không thể tải ảnh lên Cloudinary.');
      }

      const uploaded = (await uploadResponse.json()) as { secure_url?: string };
      if (!uploaded.secure_url) {
        throw new Error('Phản hồi tải ảnh không hợp lệ.');
      }

      setThumbnailUrl(uploaded.secure_url);
      toast.success('Đã tải ảnh bìa bài viết lên Cloudinary.');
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

    let scheduledIso: string | null = null;
    if (useSchedule) {
      if (!scheduledLocal.trim()) {
        setErrorMessage('Vui lòng chọn ngày giờ đặt lịch xuất bản.');
        return;
      }
      const parsedDate = new Date(scheduledLocal);
      if (Number.isNaN(parsedDate.getTime()) || parsedDate.getTime() <= Date.now()) {
        setErrorMessage('Thời gian đặt lịch phải ở trong tương lai.');
        return;
      }
      scheduledIso = parsedDate.toISOString();
    }

    const payload = {
      slug: slug.trim(),
      titleVi: titleVi.trim(),
      titleEn: titleEn.trim(),
      excerptVi: excerptVi.trim() || null,
      excerptEn: excerptEn.trim() || null,
      contentVi: contentVi.trim(),
      contentEn: contentEn.trim(),
      thumbnailUrl: thumbnailUrl.trim() || null,
      brandId: brandId.trim() || null,
      status: targetStatus,
      scheduledAt: scheduledIso,
    };

    if (mode === 'create') {
      const parsed = CreatePostRequestSchema.safeParse(payload);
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
            ? 'Đã gửi bài viết chờ Quản lý duyệt.'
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

    const parsed = UpdatePostRequestSchema.safeParse(payload);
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
      toast.success('Đã cập nhật bài viết.');
      router.push('/posts');
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Không thể cập nhật bài viết.';
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setSavingAction(null);
    }
  }

  return (
    <div className="space-y-6 rounded-2xl border border-brand-primary/12 bg-surface p-5 shadow-sm sm:p-6">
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
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.nameVi}
                </option>
              ))}
            </select>
          </div>

          {isAdmin ? (
            <div className="rounded-xl border border-brand-primary/15 bg-surface-soft/70 p-4">
              <label
                htmlFor="post-scheduled-at"
                className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-brand-primary"
              >
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
                <span>Đặt lịch xuất bản (chỉ Quản lý)</span>
              </label>
              <input
                id="post-scheduled-at"
                type="datetime-local"
                value={scheduledLocal}
                onChange={(event) => setScheduledLocal(event.target.value)}
                className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
              <p className="mt-1.5 text-xs text-text-main/70">
                Chọn thời điểm tương lai rồi bấm nút &ldquo;Lên lịch xuất bản&rdquo; bên dưới. Bài sẽ tự động hiển thị đúng giờ trên trang Tin tức.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-brand-primary/15 bg-surface-soft/70 p-4 text-xs leading-relaxed text-text-main/80">
              <p className="font-semibold text-brand-primary">Quy trình xuất bản</p>
              <p className="mt-1">
                Nhân viên có thể <strong>Lưu nháp</strong> hoặc <strong>Gửi chờ duyệt</strong>. Quản trị viên sẽ kiểm duyệt và chọn xuất bản ngay hoặc đặt lịch đăng.
              </p>
            </div>
          )}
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

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label htmlFor="post-slug" className="text-sm font-medium text-text-main">
                Đường dẫn (Slug) <span className="text-red-600">*</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  const nextLocked = !slugLocked;
                  setSlugLocked(nextLocked);
                  if (!nextLocked && titleVi.trim()) {
                    setSlug(slugifyVietnamese(titleVi));
                  }
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-brand-secondary hover:bg-surface-soft"
              >
                {slugLocked ? (
                  <>
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Đang khóa slug</span>
                  </>
                ) : (
                  <>
                    <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tự sinh theo tiêu đề VI</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center rounded-xl border border-brand-primary/20 bg-surface-soft/50 px-3.5 focus-within:border-brand-primary focus-within:bg-surface">
              <span className="select-none font-mono text-xs text-text-main/55">/tin-tuc/</span>
              <input
                id="post-slug"
                type="text"
                required
                value={slug}
                onChange={(event) => {
                  setSlugLocked(true);
                  setSlug(event.target.value);
                }}
                placeholder="khai-truong-khong-gian-moi-lomora"
                className="min-h-11 w-full bg-transparent pl-1 font-mono text-sm text-text-main focus:outline-none"
              />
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

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {errorMessage}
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
