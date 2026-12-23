'use client';

import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  EyeOff,
  Globe,
  ImagePlus,
  Images,
  Link2,
  Loader2,
  Lock,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ChangeEvent, type FormEvent, useState } from 'react';
import { toast } from 'sonner';
import {
  CreateBrandRequestSchema,
  MAX_ECOSYSTEM_GALLERY_IMAGES,
  UpdateBrandRequestSchema,
  slugifyVietnamese,
  type Brand,
} from '@hungphu/shared';
import { Button } from '@hungphu/ui';
import { useAdminSession } from '@/components/AdminSessionProvider';
import { WorkflowAlertBanner } from '@/components/workflow/workflow-ui';
import { ApiError, apiFetch } from '@/lib/api-client';
import {
  type BatchUploadProgress,
  uploadBatchImages,
  uploadSingleImage,
  validateRawImageFile,
} from '@/lib/cloudinary-upload';
import {
  fromVnDatetimeLocalToIso,
  isFutureDate,
  toVnDatetimeLocal,
} from '@/lib/vn-datetime';

type VisibilityMode = 'VISIBLE_NOW' | 'HIDDEN' | 'SCHEDULED' | 'DRAFT';

interface EcosystemFormProps {
  mode: 'create' | 'edit';
  initialData?: Brand;
}

function resolveInitialVisibility(data?: Brand): VisibilityMode {
  if (!data) {
    return 'VISIBLE_NOW';
  }
  if (data.status !== 'PUBLISHED') {
    return 'DRAFT';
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
  const { user } = useAdminSession();
  const isAdmin = user.role === 'ADMIN';
  const isLockedForEditor =
    !isAdmin &&
    mode === 'edit' &&
    Boolean(
      initialData &&
        (initialData.status === 'PUBLISHED' ||
          (initialData.createdById && initialData.createdById !== user.id))
    );
  const [nameVi, setNameVi] = useState(initialData?.nameVi ?? '');
  const [nameEn, setNameEn] = useState(initialData?.nameEn ?? '');
  const [slug, setSlug] = useState(initialData?.slug ?? '');
  const [descriptionVi, setDescriptionVi] = useState(initialData?.descriptionVi ?? '');
  const [descriptionEn, setDescriptionEn] = useState(initialData?.descriptionEn ?? '');
  const [logoUrl, setLogoUrl] = useState(initialData?.logoUrl ?? '');
  const [galleryUrls, setGalleryUrls] = useState<string[]>(initialData?.galleryUrls ?? []);
  const [phone, setPhone] = useState(initialData?.phone ?? '');
  const [openingHoursVi, setOpeningHoursVi] = useState(initialData?.openingHoursVi ?? '');
  const [openingHoursEn, setOpeningHoursEn] = useState(initialData?.openingHoursEn ?? '');
  const [addressVi, setAddressVi] = useState(initialData?.addressVi ?? '');
  const [addressEn, setAddressEn] = useState(initialData?.addressEn ?? '');
  const [externalUrl, setExternalUrl] = useState(initialData?.externalUrl ?? '');
  const [visibilityMode, setVisibilityMode] = useState<VisibilityMode>(() =>
    resolveInitialVisibility(initialData)
  );
  const [scheduledLocal, setScheduledLocal] = useState(() =>
    toVnDatetimeLocal(initialData?.scheduledAt)
  );
  const [showManualUrl, setShowManualUrl] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [galleryProgress, setGalleryProgress] = useState<BatchUploadProgress | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleNameViChange(value: string): void {
    setNameVi(value);
    if (mode === 'create') {
      setSlug(slugifyVietnamese(value));
    }
  }

  async function handleCoverUpload(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setUploadingCover(true);
    try {
      const uploadedUrl = await uploadSingleImage(file, { folder: 'hungphu/ecosystems' });
      setLogoUrl(uploadedUrl);
      toast.success('Đã tối ưu và tải ảnh bìa chính.');
    } catch (error) {
      if (error instanceof ApiError && error.status === 503) {
        setShowManualUrl(true);
        toast.error('Cloudinary chưa được cấu hình. Có thể nhập URL ảnh thủ công bên dưới.');
      } else {
        toast.error(error instanceof Error ? error.message : 'Tải ảnh bìa thất bại.');
      }
    } finally {
      setUploadingCover(false);
      event.target.value = '';
    }
  }

  async function handleGalleryUpload(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) {
      return;
    }

    const files = Array.from(fileList);
    const remainingSlots = MAX_ECOSYSTEM_GALLERY_IMAGES - galleryUrls.length;

    if (remainingSlots <= 0) {
      toast.error(`Thư viện đã đủ ${MAX_ECOSYSTEM_GALLERY_IMAGES} ảnh. Vui lòng xóa bớt trước khi thêm.`);
      event.target.value = '';
      return;
    }

    if (files.length > remainingSlots) {
      toast.error(
        `Chỉ thêm được tối đa ${remainingSlots} ảnh nữa (giới hạn ${MAX_ECOSYSTEM_GALLERY_IMAGES} ảnh con).`
      );
      event.target.value = '';
      return;
    }

    try {
      for (const file of files) {
        validateRawImageFile(file);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Tệp ảnh không hợp lệ.');
      event.target.value = '';
      return;
    }

    setGalleryProgress({
      completed: 0,
      total: files.length,
      succeeded: 0,
      failed: 0,
      orderedUrls: [],
    });

    let lastBatchSet = new Set<string>();
    try {
      const result = await uploadBatchImages(files, {
        folder: 'hungphu/ecosystems',
        concurrency: 4,
        onProgress: (progress) => {
          setGalleryProgress(progress);
          if (progress.orderedUrls.length > 0) {
            setGalleryUrls((prev) => {
              const preserved = prev.filter((url) => !lastBatchSet.has(url));
              lastBatchSet = new Set(progress.orderedUrls);
              return Array.from(new Set([...preserved, ...progress.orderedUrls])).slice(
                0,
                MAX_ECOSYSTEM_GALLERY_IMAGES
              );
            });
          }
        },
      });

      if (result.failed.length === 0) {
        toast.success(`Đã tối ưu và thêm ${result.urls.length} ảnh vào thư viện.`);
      } else {
        const failedNames = result.failed.map((item) => item.fileName).join(', ');
        if (result.urls.length > 0) {
          toast.warning(
            `Đã thêm ${result.urls.length}/${files.length} ảnh. Tệp lỗi cần tải lại: ${failedNames}`
          );
        } else {
          toast.error(`Không thể tải ảnh: ${failedNames}`);
        }
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 503) {
        toast.error('Cloudinary chưa được cấu hình trên máy chủ.');
      } else {
        toast.error(error instanceof Error ? error.message : 'Tải thư viện ảnh thất bại.');
      }
    } finally {
      setGalleryProgress(null);
      event.target.value = '';
    }
  }

  function moveGalleryItem(index: number, direction: -1 | 1): void {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= galleryUrls.length) {
      return;
    }
    setGalleryUrls((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      if (!moved) {
        return prev;
      }
      next.splice(targetIndex, 0, moved);
      return next;
    });
  }

  function removeGalleryItem(index: number): void {
    setGalleryUrls((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedLogo = logoUrl.trim();
    const trimmedExternal = externalUrl.trim();
    const autoSlug = slugifyVietnamese(nameVi.trim()) || slug.trim();

    if (isLockedForEditor) {
      return;
    }

    const submitterAction =
      ((event.nativeEvent as SubmitEvent | undefined)?.submitter as HTMLButtonElement | null)
        ?.value ?? 'default';

    let targetStatus: 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' = 'PUBLISHED';
    let isActive = true;
    let scheduledIso: string | null = null;

    if (!isAdmin) {
      targetStatus = submitterAction === 'submit_review' ? 'PENDING_REVIEW' : 'DRAFT';
      isActive = true;
      if (scheduledLocal.trim()) {
        const converted = fromVnDatetimeLocalToIso(scheduledLocal);
        if (!converted) {
          setErrorMessage('Thời gian đề xuất hiển thị không hợp lệ.');
          return;
        }
        if (new Date(converted).getTime() <= Date.now()) {
          setErrorMessage('Thời điểm đề xuất hiển thị phải ở trong tương lai.');
          return;
        }
        scheduledIso = converted;
      } else {
        scheduledIso = null;
      }
    } else if (visibilityMode === 'DRAFT') {
      targetStatus = 'DRAFT';
      isActive = true;
      scheduledIso = null;
    } else if (visibilityMode === 'HIDDEN') {
      targetStatus = 'PUBLISHED';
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
      targetStatus = 'PUBLISHED';
      isActive = true;
      scheduledIso = converted;
    }

    const createPayload = {
      slug: autoSlug,
      nameVi: nameVi.trim(),
      nameEn: nameEn.trim(),
      descriptionVi: descriptionVi.trim(),
      descriptionEn: descriptionEn.trim(),
      logoUrl: trimmedLogo ? trimmedLogo : null,
      galleryUrls,
      phone: phone.trim() || null,
      openingHoursVi: openingHoursVi.trim() || null,
      openingHoursEn: openingHoursEn.trim() || null,
      addressVi: addressVi.trim() || null,
      addressEn: addressEn.trim() || null,
      externalUrl: trimmedExternal ? trimmedExternal : null,
      isActive,
      status: targetStatus,
      scheduledAt: scheduledIso,
    };

    if (mode === 'create') {
      const parsed = CreateBrandRequestSchema.safeParse(createPayload);
      if (!parsed.success) {
        setErrorMessage(parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.');
        return;
      }

      setSaving(true);
      try {
        await apiFetch<Brand>('/admin/brands', {
          method: 'POST',
          body: JSON.stringify(createPayload),
        });
        toast.success(
          targetStatus === 'PENDING_REVIEW'
            ? 'Đã gửi Hệ sinh thái chờ Quản lý duyệt.'
            : targetStatus === 'DRAFT'
              ? 'Đã lưu nháp Hệ sinh thái.'
              : visibilityMode === 'SCHEDULED'
                ? 'Đã tạo đơn vị và hẹn giờ tự động hiển thị.'
                : 'Đã tạo mới đơn vị và đưa lên đầu danh sách.'
        );
        router.push('/ecosystems');
      } catch (error) {
        const message =
          error instanceof ApiError ? error.message : 'Không thể tạo mới đơn vị.';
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

    // Khi sửa không gửi slug (API dùng .strict() khóa đổi slug để bảo toàn SEO)
    const updatePayload = {
      nameVi: nameVi.trim(),
      nameEn: nameEn.trim(),
      descriptionVi: descriptionVi.trim(),
      descriptionEn: descriptionEn.trim(),
      logoUrl: trimmedLogo ? trimmedLogo : null,
      galleryUrls,
      phone: phone.trim() || null,
      openingHoursVi: openingHoursVi.trim() || null,
      openingHoursEn: openingHoursEn.trim() || null,
      addressVi: addressVi.trim() || null,
      addressEn: addressEn.trim() || null,
      externalUrl: trimmedExternal ? trimmedExternal : null,
      ...(isAdmin ? { isActive } : {}),
      status: targetStatus,
      scheduledAt: scheduledIso,
    };

    const parsed = UpdateBrandRequestSchema.safeParse(updatePayload);
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.');
      return;
    }

    setSaving(true);
    try {
      await apiFetch<Brand>(`/admin/brands/${initialData.id}`, {
        method: 'PATCH',
        body: JSON.stringify(updatePayload),
      });
      toast.success(
        targetStatus === 'PENDING_REVIEW'
          ? 'Đã gửi Hệ sinh thái chờ Quản lý duyệt.'
          : targetStatus === 'DRAFT'
            ? 'Đã lưu bản nháp Hệ sinh thái.'
            : 'Đã lưu thay đổi.'
      );
      router.push('/ecosystems');
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : 'Không thể lưu thay đổi.';
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  const previewSlug = slug || 'ten-he-sinh-thai';
  const busyUploading = uploadingCover || galleryProgress !== null;

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="space-y-6 rounded-2xl border border-brand-primary/12 bg-surface p-5 shadow-sm sm:p-6"
    >
      {mode === 'edit' && initialData ? (
        <WorkflowAlertBanner
          status={initialData.status}
          rejectionReason={initialData.rejectionReason}
          autoReturnedReason={initialData.autoReturnedReason}
          reviewExpiresAt={initialData.reviewExpiresAt}
          proposedAt={initialData.scheduledAt}
        />
      ) : null}

      {isLockedForEditor ? (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950"
        >
          Chỉ Quản lý (ADMIN) mới có quyền chỉnh sửa Hệ sinh thái đã xuất bản hoặc nội dung do người khác tạo. Bạn chỉ có thể xem thông tin hiện tại.
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Cột trái: Ảnh bìa chính + Thư viện ảnh con + Trạng thái hiển thị */}
        <div className="space-y-5 lg:col-span-5">
          {/* Ảnh bìa chính */}
          <div className="space-y-3">
            <div>
              <p className="text-sm font-semibold text-brand-primary">Ảnh bìa chính (4:3)</p>
              <p className="mt-0.5 text-xs text-text-main/70">
                Hiển thị trên Trang chủ và làm ảnh đầu tiên ở trang Chi tiết (tự tối ưu WebP, ảnh gốc tối đa 15MB).
              </p>
            </div>

            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-brand-primary/15 bg-surface-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoUrl || '/images/hung-phu-building.jpg'}
                alt={nameVi || 'Ảnh bìa chính'}
                className="h-full w-full object-cover"
              />
              {!logoUrl ? (
                <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                  Đang dùng ảnh mặc định
                </span>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-brand-primary/25 bg-surface px-4 text-sm font-medium text-brand-primary transition-colors hover:bg-surface-soft">
                {uploadingCover ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{uploadingCover ? 'Đang tải...' : 'Tải ảnh bìa'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(event) => void handleCoverUpload(event)}
                  disabled={busyUploading}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                onClick={() => setShowManualUrl((prev) => !prev)}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-brand-secondary transition-colors hover:bg-surface-soft"
              >
                <Link2 className="h-4 w-4" aria-hidden="true" />
                <span>{showManualUrl ? 'Ẩn ô nhập URL' : 'Nhập URL thủ công'}</span>
              </button>
            </div>

            {showManualUrl ? (
              <div>
                <label
                  htmlFor="ecosystem-logo-url"
                  className="mb-1 block text-xs font-medium text-text-main"
                >
                  Đường dẫn ảnh bìa (URL)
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
          </div>

          {/* Thư viện ảnh con (tối đa 10 ảnh) */}
          <div className="space-y-3 rounded-xl border border-brand-primary/15 bg-surface-soft/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-brand-primary">
                  Thư viện ảnh (tối đa {MAX_ECOSYSTEM_GALLERY_IMAGES} ảnh)
                </p>
                <p className="text-xs text-text-main/70">
                  Đã chọn {galleryUrls.length}/{MAX_ECOSYSTEM_GALLERY_IMAGES} ảnh. Chỉ hiển thị ở trang Chi tiết.
                </p>
              </div>

              <label
                className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                  galleryUrls.length >= MAX_ECOSYSTEM_GALLERY_IMAGES || busyUploading
                    ? 'cursor-not-allowed border-brand-primary/10 bg-surface-soft text-text-main/45'
                    : 'cursor-pointer border-brand-primary/25 bg-surface text-brand-primary hover:bg-surface-soft'
                }`}
              >
                {galleryProgress ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Images className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {galleryProgress
                    ? `Đang tải ${galleryProgress.completed}/${galleryProgress.total}...`
                    : 'Chọn nhiều ảnh'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(event) => void handleGalleryUpload(event)}
                  disabled={busyUploading || galleryUrls.length >= MAX_ECOSYSTEM_GALLERY_IMAGES}
                  className="sr-only"
                />
              </label>
            </div>

            {galleryProgress ? (
              <div className="space-y-1.5 rounded-lg border border-brand-primary/15 bg-surface p-2.5">
                <div className="flex items-center justify-between text-xs font-medium text-brand-primary">
                  <span>
                    Đang tối ưu WebP & tải lên ({galleryProgress.completed}/{galleryProgress.total} ảnh)
                  </span>
                  <span>
                    {Math.round(
                      (galleryProgress.completed / Math.max(1, galleryProgress.total)) * 100
                    )}
                    %
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-soft">
                  <div
                    className="h-full rounded-full bg-brand-primary motion-safe:transition-[width] motion-safe:duration-300 motion-reduce:transition-none"
                    style={{
                      width: `${Math.round(
                        (galleryProgress.completed / Math.max(1, galleryProgress.total)) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            ) : null}

            {galleryUrls.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {galleryUrls.map((url, idx) => (
                  <div
                    key={url}
                    className="group overflow-hidden rounded-xl border border-brand-primary/15 bg-surface"
                  >
                    <div className="relative aspect-[4/3] w-full bg-surface-soft">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`Ảnh thư viện ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-1.5 top-1.5 rounded bg-black/65 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                        {idx + 1}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-1 border-t border-brand-primary/10 px-1.5 py-1">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveGalleryItem(idx, -1)}
                          aria-label={`Chuyển ảnh ${idx + 1} sang trái`}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-text-main/75 hover:bg-surface-soft hover:text-brand-primary disabled:opacity-30"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === galleryUrls.length - 1}
                          onClick={() => moveGalleryItem(idx, 1)}
                          aria-label={`Chuyển ảnh ${idx + 1} sang phải`}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-text-main/75 hover:bg-surface-soft hover:text-brand-primary disabled:opacity-30"
                        >
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeGalleryItem(idx)}
                        aria-label={`Xóa ảnh ${idx + 1}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-brand-primary/20 bg-surface/60 px-3 py-4 text-center text-xs text-text-main/65">
                Chưa có ảnh phụ. Có thể chọn nhiều ảnh cùng lúc để tạo slide trên trang chi tiết.
              </p>
            )}
          </div>

          {/* Trạng thái hiển thị */}
          {isAdmin ? (
            <fieldset className="space-y-2.5 rounded-xl border border-brand-primary/15 bg-surface-soft/60 p-4">
              <legend className="px-1 text-sm font-semibold text-brand-primary">
                Trạng thái xuất bản &amp; Hiển thị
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
                  <span>Xuất bản &amp; Hiển thị ngay</span>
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
                  <span>Xuất bản &amp; Hẹn giờ hiển thị (Giờ VN)</span>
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
                  <span>Xuất bản nhưng đang tạm ẩn</span>
                </label>

                <label
                  className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                    visibilityMode === 'DRAFT'
                      ? 'border-brand-primary bg-surface font-semibold text-brand-primary shadow-xs'
                      : 'border-brand-primary/12 bg-surface/60 text-text-main hover:bg-surface'
                  }`}
                >
                  <input
                    type="radio"
                    name="visibilityMode"
                    checked={visibilityMode === 'DRAFT'}
                    onChange={() => setVisibilityMode('DRAFT')}
                    className="h-4 w-4 cursor-pointer accent-brand-primary"
                  />
                  <Save className="h-4 w-4 shrink-0 text-text-main/60" aria-hidden="true" />
                  <span>Lưu ở trạng thái Nháp</span>
                </label>
              </div>

              {visibilityMode === 'SCHEDULED' ? (
                <div className="pt-2">
                  <label
                    htmlFor="ecosystem-scheduled-at"
                    className="mb-1 block text-xs font-semibold text-brand-secondary"
                  >
                    Thời điểm hiển thị (Giờ Việt Nam — UTC+7)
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
                    Mục này sẽ tự động hiện trên website khi đến đúng giờ đã chọn.
                  </p>
                </div>
              ) : null}
            </fieldset>
          ) : (
            <div className="space-y-2 rounded-xl border border-brand-primary/15 bg-surface-soft/60 p-4">
              <label
                htmlFor="ecosystem-scheduled-at"
                className="flex items-center gap-1.5 text-sm font-semibold text-brand-primary"
              >
                <CalendarClock className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Đề xuất giờ hiển thị dự kiến (Tùy chọn — UTC+7)</span>
              </label>
              <input
                id="ecosystem-scheduled-at"
                type="datetime-local"
                disabled={isLockedForEditor}
                value={scheduledLocal}
                onChange={(event) => setScheduledLocal(event.target.value)}
                className="min-h-11 w-full cursor-pointer rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm text-text-main focus:border-brand-primary focus:outline-none disabled:opacity-60"
              />
              <p className="text-[11px] leading-relaxed text-text-main/70">
                Nhân viên có thể Lưu nháp hoặc Gửi chờ duyệt. Nếu quá giờ đề xuất hoặc quá 72 giờ chưa duyệt, hệ thống tự trả về Nháp.
              </p>
            </div>
          )}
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
                <span>Đường dẫn công khai (Việt – Anh):</span>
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
              rows={4}
              required
              value={descriptionVi}
              onChange={(event) => setDescriptionVi(event.target.value)}
              placeholder="Giới thiệu ngắn gọn về dịch vụ, không gian, giờ mở cửa..."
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
              rows={4}
              required
              value={descriptionEn}
              onChange={(event) => setDescriptionEn(event.target.value)}
              placeholder="Short introduction in English..."
              className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
            />
          </div>

          <fieldset className="space-y-4 rounded-xl border border-brand-primary/15 bg-surface-soft/50 p-4">
            <legend className="px-1 text-sm font-semibold text-brand-primary">
              Liên hệ, Giờ hoạt động &amp; Địa chỉ cơ sở
            </legend>

            <div>
              <label
                htmlFor="ecosystem-phone"
                className="mb-1 block text-sm font-medium text-text-main"
              >
                SĐT liên hệ riêng
              </label>
              <input
                id="ecosystem-phone"
                type="text"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="VD: 0823 689 369 hoặc 0275 3818 080 / 0332 242 484"
                className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
              <p className="mt-1 text-xs text-text-main/65">
                Để trống sẽ hiển thị &ldquo;Đang cập nhật&rdquo; trên website; có thể nhập nhiều số
                cách nhau bằng dấu /.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ecosystem-hours-vi"
                  className="mb-1 block text-sm font-medium text-text-main"
                >
                  Giờ hoạt động (Tiếng Việt)
                </label>
                <input
                  id="ecosystem-hours-vi"
                  type="text"
                  value={openingHoursVi}
                  onChange={(event) => setOpeningHoursVi(event.target.value)}
                  placeholder="08:00 – 22:00 hằng ngày"
                  className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="ecosystem-hours-en"
                  className="mb-1 block text-sm font-medium text-text-main"
                >
                  Giờ hoạt động (Tiếng Anh)
                </label>
                <input
                  id="ecosystem-hours-en"
                  type="text"
                  value={openingHoursEn}
                  onChange={(event) => setOpeningHoursEn(event.target.value)}
                  placeholder="08:00 – 22:00 daily"
                  className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ecosystem-address-vi"
                  className="mb-1 block text-sm font-medium text-text-main"
                >
                  Địa chỉ cơ sở / chi nhánh (VI)
                </label>
                <textarea
                  id="ecosystem-address-vi"
                  rows={2}
                  value={addressVi}
                  onChange={(event) => setAddressVi(event.target.value)}
                  placeholder="Tầng trệt Hưng Phú Mall, Khu đô thị Hưng Phú..."
                  className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="ecosystem-address-en"
                  className="mb-1 block text-sm font-medium text-text-main"
                >
                  Địa chỉ cơ sở / chi nhánh (EN)
                </label>
                <textarea
                  id="ecosystem-address-en"
                  rows={2}
                  value={addressEn}
                  onChange={(event) => setAddressEn(event.target.value)}
                  placeholder="Ground Floor, Hung Phu Mall, Hung Phu Urban Area..."
                  className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>
            </div>
            <p className="text-xs text-text-main/65">
              Lưu địa chỉ riêng cho từng đơn vị để phục vụ mở rộng thêm cơ sở / chi nhánh sau này.
            </p>
          </fieldset>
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

        {isAdmin ? (
          <Button
            type="submit"
            disabled={saving || busyUploading}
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
        ) : !isLockedForEditor ? (
          <>
            <button
              type="submit"
              name="intent"
              value="draft"
              disabled={saving || busyUploading}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-brand-primary/25 bg-surface px-4 text-sm font-semibold text-brand-primary hover:bg-surface-soft disabled:opacity-50"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>Lưu nháp</span>
            </button>
            <Button
              type="submit"
              name="intent"
              value="submit_review"
              disabled={saving || busyUploading}
              className="min-h-11 cursor-pointer gap-2 px-5 disabled:cursor-not-allowed"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{saving ? 'Đang gửi...' : 'Gửi chờ duyệt'}</span>
            </Button>
          </>
        ) : null}
      </div>
    </form>
  );
}
