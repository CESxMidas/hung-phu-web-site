'use client';

import {
  CalendarClock,
  CheckCircle2,
  EyeOff,
  Globe,
  ImagePlus,
  Link2,
  Loader2,
  Lock,
  Save,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ChangeEvent, type FormEvent, useState } from 'react';
import { toast } from 'sonner';
import {
  CreateBrandRequestSchema,
  UpdateBrandRequestSchema,
  slugifyVietnamese,
  type Brand,
} from '@hungphu/shared';
import { Button } from '@hungphu/ui';
import { ApiError, apiFetch } from '@/lib/api-client';
import {
  fromVnDatetimeLocalToIso,
  isFutureDate,
  toVnDatetimeLocal,
} from '@/lib/vn-datetime';

interface UploadSignatureResponse {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
}

type VisibilityMode = 'VISIBLE_NOW' | 'HIDDEN' | 'SCHEDULED';

interface EcosystemFormProps {
  mode: 'create' | 'edit';
  initialData?: Brand;
}

function resolveInitialVisibility(data?: Brand): VisibilityMode {
  if (!data) {
    return 'VISIBLE_NOW';
  }
  if (!data.isActive) {
    return 'HIDDEN';
  }
  if (isFutureDate(data.scheduledAt)) {
    return 'SCHEDULED';
  }
  return 'VISIBLE_NOW';
}

export function EcosystemForm({ mode, initialData }: EcosystemFormProps) {
  const router = useRouter();
  const [nameVi, setNameVi] = useState(initialData?.nameVi ?? '');
  const [nameEn, setNameEn] = useState(initialData?.nameEn ?? '');
  const [slug, setSlug] = useState(initialData?.slug ?? '');
  const [descriptionVi, setDescriptionVi] = useState(initialData?.descriptionVi ?? '');
  const [descriptionEn, setDescriptionEn] = useState(initialData?.descriptionEn ?? '');
  const [logoUrl, setLogoUrl] = useState(initialData?.logoUrl ?? '');
  const [externalUrl, setExternalUrl] = useState(initialData?.externalUrl ?? '');
  const [visibilityMode, setVisibilityMode] = useState<VisibilityMode>(() =>
    resolveInitialVisibility(initialData)
  );
  const [scheduledLocal, setScheduledLocal] = useState(() =>
    toVnDatetimeLocal(initialData?.scheduledAt)
  );
  const [showManualUrl, setShowManualUrl] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleNameViChange(value: string): void {
    setNameVi(value);
    setSlug(slugifyVietnamese(value));
  }

  async function handleImageUpload(event: ChangeEvent<HTMLInputElement>): Promise<void> {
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
        body: JSON.stringify({ folder: 'hungphu/ecosystems' }),
      });

      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', sig.apiKey);
      formData.append('timestamp', String(sig.timestamp));
      formData.append('signature', sig.signature);
      formData.append('folder', sig.folder);

      const uploadResponse = await fetch(
        `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
        {
          method: 'POST',
          body: formData,
        }
      );

      if (!uploadResponse.ok) {
        throw new Error('Không thể tải ảnh lên Cloudinary.');
      }

      const uploaded = (await uploadResponse.json()) as { secure_url?: string };
      if (!uploaded.secure_url) {
        throw new Error('Phản hồi tải ảnh không hợp lệ.');
      }

      setLogoUrl(uploaded.secure_url);
      toast.success('Đã tải ảnh đại diện Hệ sinh thái lên Cloudinary.');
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedLogo = logoUrl.trim();
    const trimmedExternal = externalUrl.trim();
    const autoSlug = slugifyVietnamese(nameVi.trim()) || slug.trim();

    let isActive = true;
    let scheduledIso: string | null = null;

    if (visibilityMode === 'HIDDEN') {
      isActive = false;
      scheduledIso = null;
    } else if (visibilityMode === 'SCHEDULED') {
      const converted = fromVnDatetimeLocalToIso(scheduledLocal);
      if (!converted) {
        setErrorMessage('Vui lòng chọn ngày giờ hẹn hiển thị theo giờ Việt Nam (UTC+7).');
        return;
      }
      if (new Date(converted).getTime() <= Date.now()) {
        setErrorMessage('Thời điểm hẹn giờ hiển thị phải ở trong tương lai.');
        return;
      }
      isActive = true;
      scheduledIso = converted;
    }

    const payload = {
      slug: autoSlug,
      nameVi: nameVi.trim(),
      nameEn: nameEn.trim(),
      descriptionVi: descriptionVi.trim(),
      descriptionEn: descriptionEn.trim(),
      logoUrl: trimmedLogo ? trimmedLogo : null,
      externalUrl: trimmedExternal ? trimmedExternal : null,
      isActive,
      scheduledAt: scheduledIso,
    };

    if (mode === 'create') {
      const parsed = CreateBrandRequestSchema.safeParse(payload);
      if (!parsed.success) {
        setErrorMessage(parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.');
        return;
      }

      setSaving(true);
      try {
        await apiFetch<Brand>('/admin/brands', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast.success(
          visibilityMode === 'SCHEDULED'
            ? 'Đã tạo Hệ sinh thái và hẹn giờ tự động hiển thị.'
            : 'Đã tạo mới Hệ sinh thái (đưa lên đầu danh sách).'
        );
        router.push('/ecosystems');
      } catch (error) {
        const message =
          error instanceof ApiError ? error.message : 'Không thể tạo mới Hệ sinh thái.';
        setErrorMessage(message);
        toast.error(message);
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!initialData) {
      return;
    }

    const parsed = UpdateBrandRequestSchema.safeParse(payload);
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.');
      return;
    }

    setSaving(true);
    try {
      await apiFetch<Brand>(`/admin/brands/${initialData.id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      toast.success('Đã lưu thay đổi Hệ sinh thái.');
      router.push('/ecosystems');
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : 'Không thể lưu thay đổi Hệ sinh thái.';
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  const previewSlug = slug || 'ten-he-sinh-thai';

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="space-y-6 rounded-2xl border border-brand-primary/12 bg-surface p-5 shadow-sm sm:p-6"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Cột trái: Ảnh đại diện 4:3 + Chế độ hiển thị & Hẹn giờ VN */}
        <div className="space-y-4 lg:col-span-5">
          <div>
            <p className="text-sm font-semibold text-brand-primary">Ảnh đại diện (tỉ lệ 4:3)</p>
            <p className="mt-0.5 text-xs text-text-main/70">
              Khuyến nghị ảnh không gian rõ nét (WebP/JPG, tối đa 5MB) để hiển thị đẹp trên trang chủ.
            </p>
          </div>

          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-brand-primary/15 bg-surface-soft">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoUrl || '/images/hung-phu-building.jpg'}
              alt={nameVi || 'Ảnh đại diện hệ sinh thái'}
              className="h-full w-full object-cover"
            />
            {!logoUrl ? (
              <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                Đang dùng ảnh mặc định (đồng bộ với trang công khai)
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-brand-primary/25 bg-surface px-4 text-sm font-medium text-brand-primary transition-colors hover:bg-surface-soft">
              {uploadingImage ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{uploadingImage ? 'Đang tải ảnh...' : 'Tải ảnh lên'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(event) => void handleImageUpload(event)}
                disabled={uploadingImage}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              onClick={() => setShowManualUrl((prev) => !prev)}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-brand-secondary transition-colors hover:bg-surface-soft"
            >
              <Link2 className="h-4 w-4" aria-hidden="true" />
              <span>{showManualUrl ? 'Ẩn ô nhập URL' : 'Nhập URL ảnh thủ công'}</span>
            </button>
          </div>

          {showManualUrl ? (
            <div>
              <label
                htmlFor="ecosystem-logo-url"
                className="mb-1 block text-xs font-medium text-text-main"
              >
                Đường dẫn ảnh (URL)
              </label>
              <input
                id="ecosystem-logo-url"
                type="url"
                value={logoUrl}
                onChange={(event) => setLogoUrl(event.target.value)}
                placeholder="https://res.cloudinary.com/..."
                className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>
          ) : null}

          {/* Trạng thái hiển thị: 3 chế độ (áp dụng cho cả Thêm & Sửa) */}
          <fieldset className="space-y-2.5 rounded-xl border border-brand-primary/15 bg-surface-soft/60 p-4">
            <legend className="px-1 text-sm font-semibold text-brand-primary">
              Trạng thái hiển thị
            </legend>

            <div className="space-y-2">
              <label
                className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                  visibilityMode === 'VISIBLE_NOW'
                    ? 'border-brand-primary bg-surface font-semibold text-brand-primary shadow-xs'
                    : 'border-brand-primary/12 bg-surface/60 text-text-main hover:bg-surface'
                }`}
              >
                <input
                  type="radio"
                  name="visibilityMode"
                  checked={visibilityMode === 'VISIBLE_NOW'}
                  onChange={() => setVisibilityMode('VISIBLE_NOW')}
                  className="h-4 w-4 cursor-pointer accent-brand-primary"
                />
                <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
                <span>Hiển thị ngay trên website</span>
              </label>

              <label
                className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                  visibilityMode === 'HIDDEN'
                    ? 'border-brand-primary bg-surface font-semibold text-brand-primary shadow-xs'
                    : 'border-brand-primary/12 bg-surface/60 text-text-main hover:bg-surface'
                }`}
              >
                <input
                  type="radio"
                  name="visibilityMode"
                  checked={visibilityMode === 'HIDDEN'}
                  onChange={() => setVisibilityMode('HIDDEN')}
                  className="h-4 w-4 cursor-pointer accent-brand-primary"
                />
                <EyeOff className="h-4 w-4 shrink-0 text-text-main/60" aria-hidden="true" />
                <span>Ẩn / Nháp</span>
              </label>

              <label
                className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                  visibilityMode === 'SCHEDULED'
                    ? 'border-brand-secondary bg-surface font-semibold text-brand-secondary shadow-xs'
                    : 'border-brand-primary/12 bg-surface/60 text-text-main hover:bg-surface'
                }`}
              >
                <input
                  type="radio"
                  name="visibilityMode"
                  checked={visibilityMode === 'SCHEDULED'}
                  onChange={() => setVisibilityMode('SCHEDULED')}
                  className="h-4 w-4 cursor-pointer accent-brand-secondary"
                />
                <CalendarClock
                  className="h-4 w-4 shrink-0 text-brand-secondary"
                  aria-hidden="true"
                />
                <span>Hẹn giờ tự động hiển thị (Giờ Việt Nam)</span>
              </label>
            </div>

            {visibilityMode === 'SCHEDULED' ? (
              <div className="pt-2">
                <label
                  htmlFor="ecosystem-scheduled-at"
                  className="mb-1 block text-xs font-semibold text-brand-secondary"
                >
                  Thời điểm tự động hiển thị (Giờ Việt Nam — UTC+7)
                </label>
                <input
                  id="ecosystem-scheduled-at"
                  type="datetime-local"
                  required
                  value={scheduledLocal}
                  onChange={(event) => setScheduledLocal(event.target.value)}
                  className="min-h-11 w-full cursor-pointer rounded-xl border border-brand-secondary/30 bg-surface px-3.5 text-sm text-text-main focus:border-brand-secondary focus:outline-none"
                />
                <p className="mt-1.5 text-xs text-text-main/70">
                  Trước giờ hẹn, mục này sẽ chưa hiển thị trên trang công khai. Đúng giờ hẹn, website sẽ tự động bật hiển thị.
                </p>
              </div>
            ) : null}
          </fieldset>
        </div>

        {/* Cột phải: Thông tin song ngữ + Slug khóa tự sinh */}
        <div className="space-y-4 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ecosystem-name-vi"
                className="mb-1 block text-sm font-medium text-text-main"
              >
                Tên tiếng Việt <span className="text-red-600">*</span>
              </label>
              <input
                id="ecosystem-name-vi"
                type="text"
                required
                value={nameVi}
                onChange={(event) => handleNameViChange(event.target.value)}
                placeholder="VD: Cà phê Lomora"
                className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="ecosystem-name-en"
                className="mb-1 block text-sm font-medium text-text-main"
              >
                Tên tiếng Anh <span className="text-red-600">*</span>
              </label>
              <input
                id="ecosystem-name-en"
                type="text"
                required
                value={nameEn}
                onChange={(event) => setNameEn(event.target.value)}
                placeholder="VD: Lomora Coffee"
                className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>
          </div>

          {/* Slug tự sinh (khóa cứng readOnly) + Preview 2 đường dẫn VI/EN */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="ecosystem-slug" className="text-sm font-medium text-text-main">
                Đường dẫn (Slug tự sinh)
              </label>
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-soft px-2.5 py-0.5 text-xs font-medium text-text-main/70">
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span>Tự động theo tên tiếng Việt</span>
              </span>
            </div>

            <input
              id="ecosystem-slug"
              type="text"
              readOnly
              value={slug}
              placeholder="tu-dong-sinh-tu-ten-tieng-viet"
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
                  /vi/he-sinh-thai/{previewSlug}
                </p>
                <p className="truncate">
                  <span className="font-sans font-semibold text-brand-secondary">EN:</span>{' '}
                  /en/ecosystems/{previewSlug}
                </p>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="ecosystem-external-url"
              className="mb-1 block text-sm font-medium text-text-main"
            >
              Website riêng (nếu có)
            </label>
            <input
              id="ecosystem-external-url"
              type="url"
              value={externalUrl}
              onChange={(event) => setExternalUrl(event.target.value)}
              placeholder="https://..."
              className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="ecosystem-desc-vi"
              className="mb-1 block text-sm font-medium text-text-main"
            >
              Mô tả tiếng Việt <span className="text-red-600">*</span>
            </label>
            <textarea
              id="ecosystem-desc-vi"
              rows={3}
              required
              value={descriptionVi}
              onChange={(event) => setDescriptionVi(event.target.value)}
              placeholder="Giới thiệu ngắn gọn về dịch vụ, không gian..."
              className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="ecosystem-desc-en"
              className="mb-1 block text-sm font-medium text-text-main"
            >
              Mô tả tiếng Anh <span className="text-red-600">*</span>
            </label>
            <textarea
              id="ecosystem-desc-en"
              rows={3}
              required
              value={descriptionEn}
              onChange={(event) => setDescriptionEn(event.target.value)}
              placeholder="Short introduction in English..."
              className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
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
          href="/ecosystems"
          className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-brand-primary/20 px-4 text-sm font-medium text-text-main transition-colors hover:bg-surface-soft"
        >
          Quay lại danh sách
        </Link>
        <Button
          type="submit"
          disabled={saving || uploadingImage}
          className="min-h-11 cursor-pointer gap-2 px-5 disabled:cursor-not-allowed"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {saving ? 'Đang lưu...' : mode === 'create' ? 'Tạo Hệ sinh thái' : 'Lưu thay đổi'}
          </span>
        </Button>
      </div>
    </form>
  );
}
