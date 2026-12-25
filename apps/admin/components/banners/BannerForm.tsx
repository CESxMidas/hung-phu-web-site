'use client';

import {
  AlignCenter,
  AlignLeft,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  EyeOff,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  Link2,
  Loader2,
  Monitor,
  Save,
  Send,
  Smartphone,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ChangeEvent, type FormEvent, useState } from 'react';
import { toast } from 'sonner';
import {
  type Banner,
  type BannerDisplayMode,
  type BannerTextAlign,
  CreateBannerRequestSchema,
  UpdateBannerRequestSchema,
} from '@hungphu/shared';
import { Button } from '@hungphu/ui';
import { useAdminSession } from '@/components/AdminSessionProvider';
import { WorkflowAlertBanner } from '@/components/workflow/workflow-ui';
import { ApiError, apiFetch } from '@/lib/api-client';
import { uploadSingleImage } from '@/lib/cloudinary-upload';
import {
  fromVnDatetimeLocalToIso,
  isFutureDate,
  toVnDatetimeLocal,
} from '@/lib/vn-datetime';

type VisibilityMode = 'VISIBLE_NOW' | 'HIDDEN' | 'SCHEDULED' | 'DRAFT';
type PreviewDevice = 'PC' | 'MOBILE';
type PreviewLocale = 'vi' | 'en';
type ImageSlot = 'imageUrlVi' | 'imageUrlEn' | 'mobileImageUrlVi' | 'mobileImageUrlEn';

interface BannerFormProps {
  mode: 'create' | 'edit';
  initialData?: Banner;
}

function getBannerAspectHint(
  slot: ImageSlot,
  dims: { width: number; height: number } | undefined,
  displayMode: BannerDisplayMode
): { tone: 'ok' | 'info' | 'warn'; text: string } | null {
  if (!dims || dims.width <= 0 || dims.height <= 0) {
    return null;
  }
  const ratio = dims.width / dims.height;
  const isMobileSlot = slot === 'mobileImageUrlVi' || slot === 'mobileImageUrlEn';

  if (isMobileSlot) {
    if (ratio >= 1.2 && ratio <= 1.5) {
      return {
        tone: 'ok',
        text: `Khớp tỉ lệ chuẩn Mobile 4:3 (${dims.width}×${dims.height})`,
      };
    }
    return {
      tone: 'info',
      text: `Kích thước ${dims.width}×${dims.height} — khuyên dùng 1200×900 (4:3) để hiển thị cân đối trên điện thoại`,
    };
  }

  if (ratio >= 1.6 && ratio <= 1.95) {
    return {
      tone: 'ok',
      text: `Khớp tỉ lệ chuẩn Desktop 16:9 (${dims.width}×${dims.height})`,
    };
  }
  if (displayMode === 'IMAGE_ONLY') {
    return {
      tone: 'info',
      text: `Ảnh ${dims.width}×${dims.height}: giữ nguyên toàn bộ chữ, tự thêm nền mờ đồng tông hai bên nếu màn hình rộng`,
    };
  }
  if (ratio < 1.3) {
    return {
      tone: 'warn',
      text: `Ảnh vuông/dọc (${dims.width}×${dims.height}) dễ bị cắt trên Desktop khi phủ chữ — nên dùng ảnh ngang 16:9 hoặc chuyển sang Poster có sẵn chữ`,
    };
  }
  return {
    tone: 'info',
    text: `Ảnh ngang ${dims.width}×${dims.height} — tự căn phủ kín khung 16:9`,
  };
}

function resolveInitialVisibility(data?: Banner): VisibilityMode {
  if (!data) {
    return 'VISIBLE_NOW';
  }
  if (data.status !== 'PUBLISHED') {
    return 'DRAFT';
  }
  if (!data.isActive) {
    return 'HIDDEN';
  }
  if (isFutureDate(data.startAt) || Boolean(data.startAt) || Boolean(data.endAt)) {
    return 'SCHEDULED';
  }
  return 'VISIBLE_NOW';
}

const QUICK_HREFS = [
  { label: 'Hệ sinh thái (VI)', href: '/vi/he-sinh-thai' },
  { label: 'Tin tức (VI)', href: '/vi/tin-tuc' },
  { label: 'Liên hệ (VI)', href: '/vi/lien-he' },
];

export function BannerForm({ mode, initialData }: BannerFormProps) {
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

  const [displayMode, setDisplayMode] = useState<BannerDisplayMode>(
    initialData?.displayMode ?? 'IMAGE_WITH_OVERLAY'
  );
  const [imageUrlVi, setImageUrlVi] = useState(initialData?.imageUrlVi ?? '');
  const [imageUrlEn, setImageUrlEn] = useState(initialData?.imageUrlEn ?? '');
  const [mobileImageUrlVi, setMobileImageUrlVi] = useState(initialData?.mobileImageUrlVi ?? '');
  const [mobileImageUrlEn, setMobileImageUrlEn] = useState(initialData?.mobileImageUrlEn ?? '');

  const [badgeVi, setBadgeVi] = useState(initialData?.badgeVi ?? '');
  const [badgeEn, setBadgeEn] = useState(initialData?.badgeEn ?? '');
  const [titleVi, setTitleVi] = useState(initialData?.titleVi ?? '');
  const [titleEn, setTitleEn] = useState(initialData?.titleEn ?? '');
  const [subtitleVi, setSubtitleVi] = useState(initialData?.subtitleVi ?? '');
  const [subtitleEn, setSubtitleEn] = useState(initialData?.subtitleEn ?? '');

  const [ctaLabelVi, setCtaLabelVi] = useState(initialData?.ctaLabelVi ?? '');
  const [ctaLabelEn, setCtaLabelEn] = useState(initialData?.ctaLabelEn ?? '');
  const [ctaHref, setCtaHref] = useState(initialData?.ctaHref ?? '');
  const [secondaryCtaLabelVi, setSecondaryCtaLabelVi] = useState(
    initialData?.secondaryCtaLabelVi ?? ''
  );
  const [secondaryCtaLabelEn, setSecondaryCtaLabelEn] = useState(
    initialData?.secondaryCtaLabelEn ?? ''
  );
  const [secondaryCtaHref, setSecondaryCtaHref] = useState(
    initialData?.secondaryCtaHref ?? ''
  );
  const [openInNewTab, setOpenInNewTab] = useState(initialData?.openInNewTab ?? false);
  const [textAlign, setTextAlign] = useState<BannerTextAlign>(initialData?.textAlign ?? 'LEFT');

  const [visibilityMode, setVisibilityMode] = useState<VisibilityMode>(() =>
    resolveInitialVisibility(initialData)
  );
  const [startLocal, setStartLocal] = useState(() => toVnDatetimeLocal(initialData?.startAt));
  const [endLocal, setEndLocal] = useState(() => toVnDatetimeLocal(initialData?.endAt));

  const [showManualUrls, setShowManualUrls] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<ImageSlot | null>(null);
  const [imageDimensions, setImageDimensions] = useState<
    Partial<Record<ImageSlot, { width: number; height: number }>>
  >({});
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>('PC');
  const [previewLocale, setPreviewLocale] = useState<PreviewLocale>('vi');

  function setImageValue(slot: ImageSlot, url: string): void {
    if (slot === 'imageUrlVi') setImageUrlVi(url);
    if (slot === 'imageUrlEn') setImageUrlEn(url);
    if (slot === 'mobileImageUrlVi') setMobileImageUrlVi(url);
    if (slot === 'mobileImageUrlEn') setMobileImageUrlEn(url);
  }

  function getImageValue(slot: ImageSlot): string {
    if (slot === 'imageUrlVi') return imageUrlVi;
    if (slot === 'imageUrlEn') return imageUrlEn;
    if (slot === 'mobileImageUrlVi') return mobileImageUrlVi;
    return mobileImageUrlEn;
  }

  async function handleImageUpload(
    slot: ImageSlot,
    event: ChangeEvent<HTMLInputElement>
  ): Promise<void> {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setUploadingSlot(slot);
    try {
      const url = await uploadSingleImage(file, { folder: 'hungphu/banners' });
      setImageValue(slot, url);
      toast.success('Đã tối ưu và tải ảnh banner lên Cloudinary.');
    } catch (error) {
      if (error instanceof ApiError && error.status === 503) {
        setShowManualUrls(true);
        toast.error('Cloudinary chưa được cấu hình. Có thể dán URL ảnh thủ công bên dưới.');
      } else {
        toast.error(error instanceof Error ? error.message : 'Tải ảnh thất bại.');
      }
    } finally {
      setUploadingSlot(null);
      event.target.value = '';
    }
  }

  async function handleSubmit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    if (isLockedForEditor) {
      return;
    }

    const submitterAction =
      ((event.nativeEvent as SubmitEvent | undefined)?.submitter as HTMLButtonElement | null)
        ?.value ?? 'default';

    let targetStatus: 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' = 'PUBLISHED';
    let isActive = true;
    let startAt: Date | null = null;
    let endAt: Date | null = null;

    if (!isAdmin) {
      targetStatus = submitterAction === 'submit_review' ? 'PENDING_REVIEW' : 'DRAFT';
      isActive = true;
      if (startLocal.trim()) {
        const startIso = fromVnDatetimeLocalToIso(startLocal);
        if (!startIso) {
          const msg = 'Thời gian bắt đầu không hợp lệ.';
          setErrorMessage(msg);
          toast.error(msg);
          return;
        }
        startAt = new Date(startIso);
        if (startAt.getTime() <= Date.now()) {
          const msg = 'Thời gian bắt đầu hiển thị phải nằm ở tương lai.';
          setErrorMessage(msg);
          toast.error(msg);
          return;
        }
      }
      if (endLocal.trim()) {
        const endIso = fromVnDatetimeLocalToIso(endLocal);
        if (!endIso) {
          const msg = 'Thời gian kết thúc không hợp lệ.';
          setErrorMessage(msg);
          toast.error(msg);
          return;
        }
        endAt = new Date(endIso);
        if (endAt.getTime() <= Date.now()) {
          const msg = 'Thời gian kết thúc hiển thị phải nằm ở tương lai.';
          setErrorMessage(msg);
          toast.error(msg);
          return;
        }
      }
      if (startAt && endAt && endAt.getTime() <= startAt.getTime()) {
        const msg = 'Thời gian kết thúc phải sau thời gian bắt đầu.';
        setErrorMessage(msg);
        toast.error(msg);
        return;
      }
    } else if (visibilityMode === 'DRAFT') {
      targetStatus = 'DRAFT';
      isActive = true;
    } else if (visibilityMode === 'HIDDEN') {
      targetStatus = 'PUBLISHED';
      isActive = false;
    } else if (visibilityMode === 'SCHEDULED') {
      if (!startLocal && !endLocal) {
        const msg = 'Vui lòng chọn ít nhất Thời gian bắt đầu hoặc Thời gian kết thúc (giờ VN).';
        setErrorMessage(msg);
        toast.error(msg);
        return;
      }

      if (startLocal) {
        const startIso = fromVnDatetimeLocalToIso(startLocal);
        if (!startIso) {
          const msg = 'Thời gian bắt đầu không hợp lệ.';
          setErrorMessage(msg);
          toast.error(msg);
          return;
        }
        startAt = new Date(startIso);
      }

      if (endLocal) {
        const endIso = fromVnDatetimeLocalToIso(endLocal);
        if (!endIso) {
          const msg = 'Thời gian kết thúc không hợp lệ.';
          setErrorMessage(msg);
          toast.error(msg);
          return;
        }
        endAt = new Date(endIso);
      }

      if (startAt && endAt && endAt.getTime() <= startAt.getTime()) {
        const msg = 'Thời gian kết thúc phải sau thời gian bắt đầu.';
        setErrorMessage(msg);
        toast.error(msg);
        return;
      }
    }

    const basePayload = {
      placement: 'HOME_HERO' as const,
      displayMode,
      imageUrlVi: imageUrlVi.trim(),
      imageUrlEn: imageUrlEn.trim() || null,
      mobileImageUrlVi: mobileImageUrlVi.trim() || null,
      mobileImageUrlEn: mobileImageUrlEn.trim() || null,
      badgeVi: displayMode === 'IMAGE_WITH_OVERLAY' ? badgeVi.trim() || null : null,
      badgeEn: displayMode === 'IMAGE_WITH_OVERLAY' ? badgeEn.trim() || null : null,
      titleVi: titleVi.trim(),
      titleEn: titleEn.trim(),
      subtitleVi: displayMode === 'IMAGE_WITH_OVERLAY' ? subtitleVi.trim() || null : null,
      subtitleEn: displayMode === 'IMAGE_WITH_OVERLAY' ? subtitleEn.trim() || null : null,
      ctaLabelVi: displayMode === 'IMAGE_WITH_OVERLAY' ? ctaLabelVi.trim() || null : null,
      ctaLabelEn: displayMode === 'IMAGE_WITH_OVERLAY' ? ctaLabelEn.trim() || null : null,
      ctaHref: ctaHref.trim() || null,
      secondaryCtaLabelVi:
        displayMode === 'IMAGE_WITH_OVERLAY' ? secondaryCtaLabelVi.trim() || null : null,
      secondaryCtaLabelEn:
        displayMode === 'IMAGE_WITH_OVERLAY' ? secondaryCtaLabelEn.trim() || null : null,
      secondaryCtaHref:
        displayMode === 'IMAGE_WITH_OVERLAY' ? secondaryCtaHref.trim() || null : null,
      openInNewTab,
      textAlign,
      ...(isAdmin || mode === 'create' ? { isActive } : {}),
      status: targetStatus,
      startAt,
      endAt,
    };

    const schema = mode === 'create' ? CreateBannerRequestSchema : UpdateBannerRequestSchema;
    const parsed = schema.safeParse(basePayload);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message ?? 'Dữ liệu Banner chưa hợp lệ.';
      setErrorMessage(msg);
      toast.error(msg);
      return;
    }

    setSaving(true);
    try {
      if (mode === 'create') {
        await apiFetch<Banner>('/admin/banners', {
          method: 'POST',
          body: JSON.stringify(parsed.data),
        });
        toast.success(
          targetStatus === 'PENDING_REVIEW'
            ? 'Đã gửi Banner chờ Quản lý duyệt.'
            : targetStatus === 'DRAFT'
              ? 'Đã lưu nháp Banner.'
              : 'Đã tạo Banner mới và đẩy lên đầu Trang chủ.'
        );
      } else if (initialData) {
        await apiFetch<Banner>(`/admin/banners/${initialData.id}`, {
          method: 'PATCH',
          body: JSON.stringify(parsed.data),
        });
        toast.success(
          targetStatus === 'PENDING_REVIEW'
            ? 'Đã gửi Banner chờ Quản lý duyệt.'
            : targetStatus === 'DRAFT'
              ? 'Đã lưu bản nháp Banner.'
              : 'Đã cập nhật Banner Trang chủ.'
        );
      }
      router.push('/banners');
      router.refresh();
    } catch (error) {
      const msg = error instanceof ApiError ? error.message : 'Không thể lưu Banner.';
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  // Tính dữ liệu hiển thị cho Live Preview
  const previewImageSrc = (() => {
    if (previewDevice === 'MOBILE') {
      if (previewLocale === 'en') {
        return (
          mobileImageUrlEn.trim() ||
          mobileImageUrlVi.trim() ||
          imageUrlEn.trim() ||
          imageUrlVi.trim()
        );
      }
      return mobileImageUrlVi.trim() || imageUrlVi.trim();
    }
    if (previewLocale === 'en') {
      return imageUrlEn.trim() || imageUrlVi.trim();
    }
    return imageUrlVi.trim();
  })();

  const hasMobilePreviewImage =
    previewLocale === 'en'
      ? Boolean(mobileImageUrlEn.trim() || mobileImageUrlVi.trim())
      : Boolean(mobileImageUrlVi.trim());

  const previewBadge = previewLocale === 'vi' ? badgeVi.trim() : badgeEn.trim();
  const previewTitle =
    (previewLocale === 'vi' ? titleVi.trim() : titleEn.trim()) ||
    (previewLocale === 'vi' ? 'Tiêu đề Banner Trang chủ' : 'Home Hero Banner Title');
  const previewSubtitle = previewLocale === 'vi' ? subtitleVi.trim() : subtitleEn.trim();
  const previewPrimaryCta =
    (previewLocale === 'vi' ? ctaLabelVi.trim() : ctaLabelEn.trim()) ||
    (ctaHref.trim() ? (previewLocale === 'vi' ? 'Khám phá ngay' : 'Explore now') : '');
  const previewSecondaryCta =
    previewLocale === 'vi' ? secondaryCtaLabelVi.trim() : secondaryCtaLabelEn.trim();

  const imageSlots: Array<{
    slot: ImageSlot;
    label: string;
    hint: string;
    required?: boolean;
  }> = [
    {
      slot: 'imageUrlVi',
      label: 'Ảnh Desktop Tiếng Việt (Chính)',
      hint: 'Khuyên dùng poster desktop 1920×1080 (tỉ lệ 16:9, < 5MB). Dùng làm fallback nếu chưa tải ảnh khác.',
      required: true,
    },
    {
      slot: 'imageUrlEn',
      label: 'Ảnh Desktop Tiếng Anh (Tùy chọn)',
      hint: 'Poster desktop 1920×1080 (16:9). Chỉ cần tải nếu bản /en dùng ảnh riêng.',
    },
    {
      slot: 'mobileImageUrlVi',
      label: 'Ảnh Mobile Tiếng Việt (Tùy chọn)',
      hint: 'Khuyên dùng ảnh mobile 1200×900 (tỉ lệ 4:3); chữ quan trọng đặt trong vùng giữa 80%.',
    },
    {
      slot: 'mobileImageUrlEn',
      label: 'Ảnh Mobile Tiếng Anh (Tùy chọn)',
      hint: 'Khuyên dùng ảnh mobile 1200×900 (tỉ lệ 4:3) cho bản /en; chữ quan trọng đặt trong vùng giữa 80%.',
    },
  ];

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 xl:grid-cols-12 xl:items-start">
      {/* Cột trái: Toàn bộ cấu hình form */}
      <div className="space-y-6 xl:col-span-7">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/banners"
            className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Quay lại danh sách Banner</span>
          </Link>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          >
            {errorMessage}
          </div>
        ) : null}

        {/* Bước 1: Chọn chế độ hiển thị */}
        <section className="rounded-2xl border border-brand-primary/12 bg-surface p-5 shadow-sm sm:p-6">
          <h2 className="text-base font-bold text-brand-primary">1. Chọn kiểu hiển thị Banner</h2>
          <p className="mt-1 text-xs text-text-main/70">
            Chọn đúng kiểu để ảnh không bị phủ tối đè mất chữ đã thiết kế sẵn.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setDisplayMode('IMAGE_WITH_OVERLAY')}
              className={`flex min-h-24 cursor-pointer items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                displayMode === 'IMAGE_WITH_OVERLAY'
                  ? 'border-brand-primary bg-brand-primary/8 ring-2 ring-brand-primary/20'
                  : 'border-brand-primary/15 bg-surface hover:bg-surface-soft/70'
              }`}
            >
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-primary text-white">
                <Layers className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold text-brand-primary">Ảnh + Chữ CMS</p>
                <p className="mt-1 text-xs leading-relaxed text-text-main/75">
                  Hiển thị lớp phủ Emerald kèm tiêu đề, mô tả, 1 nút trên Mobile và tối đa 2 nút
                  trên PC.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setDisplayMode('IMAGE_ONLY')}
              className={`flex min-h-24 cursor-pointer items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                displayMode === 'IMAGE_ONLY'
                  ? 'border-brand-primary bg-brand-primary/8 ring-2 ring-brand-primary/20'
                  : 'border-brand-primary/15 bg-surface hover:bg-surface-soft/70'
              }`}
            >
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-accent text-brand-primary">
                <ImageIcon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold text-brand-primary">Poster có sẵn chữ</p>
                <p className="mt-1 text-xs leading-relaxed text-text-main/75">
                  Giữ ảnh sạch 100%, không phủ tối, không chèn chữ đè; bấm thẳng vào ảnh để mở
                  liên kết.
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* Bước 2: Upload hình ảnh */}
        <section className="rounded-2xl border border-brand-primary/12 bg-surface p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-brand-primary">
                2. Hình ảnh Banner (Cloudinary)
              </h2>
              <p className="mt-0.5 text-xs text-text-main/70">
                Hỗ trợ JPG, PNG, WebP tối đa 5MB.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowManualUrls((prev) => !prev)}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-brand-secondary hover:bg-brand-secondary/10"
            >
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showManualUrls ? 'Ẩn ô nhập URL' : 'Nhập URL thủ công'}</span>
            </button>
          </div>

          {displayMode === 'IMAGE_ONLY' && !mobileImageUrlVi.trim() && !mobileImageUrlEn.trim() ? (
            <div
              role="note"
              className="mt-4 rounded-xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950"
            >
              Chế độ poster có sẵn chữ chưa có ảnh Mobile riêng: hệ thống tự co gọn để không cắt
              chữ kèm nền mờ đồng tông, tuy nhiên khuyến khích tải thêm ảnh Mobile{' '}
              <strong>1200×900 (4:3)</strong> để đạt trải nghiệm tràn khung tốt nhất trên điện
              thoại.
            </div>
          ) : null}

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {imageSlots.map(({ slot, label, hint, required }) => {
              const currentUrl = getImageValue(slot);
              const isUploading = uploadingSlot === slot;
              const aspectHint = currentUrl
                ? getBannerAspectHint(slot, imageDimensions[slot], displayMode)
                : null;
              return (
                <div
                  key={slot}
                  className="flex flex-col justify-between rounded-xl border border-brand-primary/15 bg-surface-soft/45 p-3.5"
                >
                  <div>
                    <p className="text-xs font-bold text-brand-primary">
                      {label} {required ? <span className="text-red-700">*</span> : null}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-text-main/65">{hint}</p>

                    {currentUrl ? (
                      <>
                        <div className="relative mt-3 aspect-video overflow-hidden rounded-lg border border-brand-primary/15 bg-brand-primary">
                          {displayMode === 'IMAGE_ONLY' ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={currentUrl}
                              alt=""
                              aria-hidden="true"
                              className="absolute inset-0 h-full w-full scale-110 object-cover opacity-70 blur-lg saturate-125"
                            />
                          ) : null}
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={currentUrl}
                            alt={label}
                            onLoad={(event) => {
                              const { naturalWidth, naturalHeight } = event.currentTarget;
                              if (naturalWidth > 0 && naturalHeight > 0) {
                                setImageDimensions((prev) => {
                                  const existing = prev[slot];
                                  if (
                                    existing?.width === naturalWidth &&
                                    existing?.height === naturalHeight
                                  ) {
                                    return prev;
                                  }
                                  return {
                                    ...prev,
                                    [slot]: { width: naturalWidth, height: naturalHeight },
                                  };
                                });
                              }
                            }}
                            className={`relative z-10 h-full w-full ${
                              displayMode === 'IMAGE_ONLY' ? 'object-contain' : 'object-cover'
                            }`}
                          />
                          {!required ? (
                            <button
                              type="button"
                              onClick={() => setImageValue(slot, '')}
                              aria-label={`Xóa ${label}`}
                              className="absolute top-2 right-2 z-20 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-black/65 text-white hover:bg-red-600"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          ) : null}
                        </div>

                        {aspectHint ? (
                          <p
                            className={`mt-2 rounded-lg px-2.5 py-1.5 text-[11px] leading-snug font-medium ${
                              aspectHint.tone === 'ok'
                                ? 'bg-emerald-50 text-emerald-900'
                                : aspectHint.tone === 'warn'
                                  ? 'bg-amber-50 text-amber-950'
                                  : 'bg-brand-secondary/10 text-brand-secondary'
                            }`}
                          >
                            {aspectHint.text}
                          </p>
                        ) : null}
                      </>
                    ) : null}
                  </div>

                  <div className="mt-3 space-y-2">
                    <label className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-brand-primary/25 bg-surface px-3 text-xs font-semibold text-brand-primary transition-colors hover:bg-brand-primary/8">
                      {isUploading ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <ImagePlus className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>
                        {isUploading
                          ? 'Đang tải...'
                          : currentUrl
                            ? 'Thay ảnh khác'
                            : 'Chọn ảnh tải lên'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={Boolean(uploadingSlot)}
                        onChange={(event) => void handleImageUpload(slot, event)}
                        className="sr-only"
                      />
                    </label>

                    {showManualUrls ? (
                      <input
                        type="url"
                        value={currentUrl}
                        onChange={(event) => setImageValue(slot, event.target.value)}
                        placeholder="https://res.cloudinary.com/..."
                        aria-label={`URL ${label}`}
                        className="min-h-10 w-full rounded-lg border border-brand-primary/20 bg-surface px-2.5 text-xs text-text-main"
                      />
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bước 3: Nội dung & Liên kết */}
        <section className="space-y-4 rounded-2xl border border-brand-primary/12 bg-surface p-5 shadow-sm sm:p-6">
          <div>
            <h2 className="text-base font-bold text-brand-primary">
              3. Thông tin &amp; Liên kết điều hướng
            </h2>
            <p className="mt-0.5 text-xs text-text-main/70">
              {displayMode === 'IMAGE_ONLY'
                ? 'Chế độ Poster có sẵn chữ: Tên bên dưới chỉ dùng quản lý trong Admin và mô tả SEO/alt ảnh, không in đè lên hình.'
                : 'Nhập đầy đủ tiếng Việt & tiếng Anh; có thể để trống nút bấm nếu chỉ muốn giới thiệu hình ảnh.'}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="banner-titleVi" className="block text-xs font-semibold text-text-main">
                {displayMode === 'IMAGE_ONLY'
                  ? 'Tên banner tiếng Việt (Quản lý & alt SEO)'
                  : 'Tiêu đề chính tiếng Việt'}{' '}
                <span className="text-red-700">*</span>
              </label>
              <input
                id="banner-titleVi"
                type="text"
                required
                value={titleVi}
                onChange={(event) => setTitleVi(event.target.value)}
                placeholder="Khai trương không gian mới tại Hưng Phú"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="banner-titleEn" className="block text-xs font-semibold text-text-main">
                {displayMode === 'IMAGE_ONLY'
                  ? 'Tên banner tiếng Anh (Quản lý & alt SEO)'
                  : 'Tiêu đề chính tiếng Anh'}{' '}
                <span className="text-red-700">*</span>
              </label>
              <input
                id="banner-titleEn"
                type="text"
                required
                value={titleEn}
                onChange={(event) => setTitleEn(event.target.value)}
                placeholder="Grand Opening at Hung Phu Urban Area"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>
          </div>

          {displayMode === 'IMAGE_WITH_OVERLAY' ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="banner-badgeVi"
                    className="block text-xs font-semibold text-text-main"
                  >
                    Nhãn nhỏ tiếng Việt (Tùy chọn)
                  </label>
                  <input
                    id="banner-badgeVi"
                    type="text"
                    value={badgeVi}
                    onChange={(event) => setBadgeVi(event.target.value)}
                    placeholder="Khu đô thị Hưng Phú"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="banner-badgeEn"
                    className="block text-xs font-semibold text-text-main"
                  >
                    Nhãn nhỏ tiếng Anh (Tùy chọn)
                  </label>
                  <input
                    id="banner-badgeEn"
                    type="text"
                    value={badgeEn}
                    onChange={(event) => setBadgeEn(event.target.value)}
                    placeholder="Hung Phu Urban Area"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="banner-subtitleVi"
                    className="block text-xs font-semibold text-text-main"
                  >
                    Mô tả ngắn tiếng Việt
                  </label>
                  <textarea
                    id="banner-subtitleVi"
                    rows={3}
                    value={subtitleVi}
                    onChange={(event) => setSubtitleVi(event.target.value)}
                    placeholder="Ưu đãi và tiện ích đồng bộ phục vụ cư dân mỗi ngày..."
                    className="mt-1.5 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 py-2.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="banner-subtitleEn"
                    className="block text-xs font-semibold text-text-main"
                  >
                    Mô tả ngắn tiếng Anh
                  </label>
                  <textarea
                    id="banner-subtitleEn"
                    rows={3}
                    value={subtitleEn}
                    onChange={(event) => setSubtitleEn(event.target.value)}
                    placeholder="Integrated coffee, supermarket, dining and community services..."
                    className="mt-1.5 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 py-2.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-text-main">Căn lề nội dung</span>
                <div className="mt-1.5 inline-flex gap-2">
                  <button
                    type="button"
                    onClick={() => setTextAlign('LEFT')}
                    className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-4 text-xs font-semibold ${
                      textAlign === 'LEFT'
                        ? 'border-brand-primary bg-brand-primary text-white'
                        : 'border-brand-primary/20 bg-surface text-text-main hover:bg-surface-soft'
                    }`}
                  >
                    <AlignLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Căn trái</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTextAlign('CENTER')}
                    className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-4 text-xs font-semibold ${
                      textAlign === 'CENTER'
                        ? 'border-brand-primary bg-brand-primary text-white'
                        : 'border-brand-primary/20 bg-surface text-text-main hover:bg-surface-soft'
                    }`}
                  >
                    <AlignCenter className="h-4 w-4" aria-hidden="true" />
                    <span>Căn giữa</span>
                  </button>
                </div>
              </div>

              {/* Nút chính */}
              <div className="rounded-xl border border-brand-primary/15 bg-surface-soft/55 p-4 space-y-3">
                <p className="text-xs font-bold text-brand-primary">
                  Nút bấm chính (hiển thị trên cả Mobile &amp; PC)
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={ctaLabelVi}
                    onChange={(event) => setCtaLabelVi(event.target.value)}
                    placeholder="Chữ nút VI (VD: Khám phá hệ sinh thái)"
                    aria-label="Nhãn nút chính tiếng Việt"
                    className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm"
                  />
                  <input
                    type="text"
                    value={ctaLabelEn}
                    onChange={(event) => setCtaLabelEn(event.target.value)}
                    placeholder="Chữ nút EN (VD: Explore Ecosystem)"
                    aria-label="Nhãn nút chính tiếng Anh"
                    className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm"
                  />
                </div>
                <div>
                  <input
                    type="text"
                    value={ctaHref}
                    onChange={(event) => setCtaHref(event.target.value)}
                    placeholder="Đường dẫn nút chính (VD: /vi/he-sinh-thai hoặc https://...)"
                    aria-label="Đường dẫn nút chính"
                    className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm"
                  />
                  <p className="mt-1.5 text-[11px] text-text-main/65">
                    Đường dẫn nội bộ tự đổi theo ngôn ngữ khách đang xem.
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {QUICK_HREFS.map((preset) => (
                      <button
                        key={preset.href}
                        type="button"
                        onClick={() => setCtaHref(preset.href)}
                        className="cursor-pointer rounded-md border border-brand-primary/20 bg-surface px-2.5 py-1 text-[11px] font-medium text-brand-primary hover:bg-brand-primary/10"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Nút phụ (PC/Laptop) */}
              <div className="rounded-xl border border-brand-primary/15 bg-surface-soft/55 p-4 space-y-3">
                <p className="text-xs font-bold text-brand-secondary">
                  Nút bấm phụ (chỉ hiển thị thêm trên PC / Laptop)
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={secondaryCtaLabelVi}
                    onChange={(event) => setSecondaryCtaLabelVi(event.target.value)}
                    placeholder="Chữ nút phụ VI (VD: Liên hệ tư vấn)"
                    aria-label="Nhãn nút phụ tiếng Việt"
                    className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm"
                  />
                  <input
                    type="text"
                    value={secondaryCtaLabelEn}
                    onChange={(event) => setSecondaryCtaLabelEn(event.target.value)}
                    placeholder="Chữ nút phụ EN (VD: Contact Us)"
                    aria-label="Nhãn nút phụ tiếng Anh"
                    className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm"
                  />
                </div>
                <input
                  type="text"
                  value={secondaryCtaHref}
                  onChange={(event) => setSecondaryCtaHref(event.target.value)}
                  placeholder="Đường dẫn nút phụ (VD: /vi/lien-he)"
                  aria-label="Đường dẫn nút phụ"
                  className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm"
                />
                <p className="text-[11px] text-text-main/65">
                  Đường dẫn nội bộ tự đổi theo ngôn ngữ khách đang xem.
                </p>
              </div>
            </>
          ) : (
            <div>
              <label htmlFor="banner-image-href" className="block text-xs font-semibold text-text-main">
                Liên kết chuyển hướng khi bấm vào ảnh banner (Tùy chọn)
              </label>
              <input
                id="banner-image-href"
                type="text"
                value={ctaHref}
                onChange={(event) => setCtaHref(event.target.value)}
                placeholder="/vi/tin-tuc hoặc https://..."
                className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm"
              />
              <p className="mt-1.5 text-[11px] text-text-main/65">
                Đường dẫn nội bộ tự đổi theo ngôn ngữ khách đang xem.
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_HREFS.map((preset) => (
                  <button
                    key={preset.href}
                    type="button"
                    onClick={() => setCtaHref(preset.href)}
                    className="cursor-pointer rounded-md border border-brand-primary/20 bg-surface-soft px-2.5 py-1 text-[11px] font-medium text-brand-primary hover:bg-brand-primary/10"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-text-main">
            <input
              type="checkbox"
              checked={openInNewTab}
              onChange={(event) => setOpenInNewTab(event.target.checked)}
              className="h-4 w-4 accent-brand-primary"
            />
            <span>Mở liên kết ở tab trình duyệt mới (khi trỏ ra website ngoài)</span>
          </label>
        </section>

        {/* Bước 4: Lịch hiển thị giờ Việt Nam (UTC+7) */}
        <section className="rounded-2xl border border-brand-primary/12 bg-surface p-5 shadow-sm sm:p-6">
          {mode === 'edit' && initialData ? (
            <div className="mb-4 space-y-3">
              <WorkflowAlertBanner
                status={initialData.status}
                rejectionReason={initialData.rejectionReason}
                autoReturnedReason={initialData.autoReturnedReason}
                reviewExpiresAt={initialData.reviewExpiresAt}
                proposedAt={initialData.startAt}
              />
            </div>
          ) : null}

          {isLockedForEditor ? (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950"
            >
              Chỉ Quản lý (ADMIN) mới có quyền chỉnh sửa Banner đã xuất bản hoặc do người khác tạo.
            </div>
          ) : null}

          <h2 className="text-base font-bold text-brand-primary">
            4. Lịch hiển thị (Giờ Việt Nam UTC+7)
          </h2>

          {isAdmin ? (
            <>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <button
                  type="button"
                  onClick={() => setVisibilityMode('VISIBLE_NOW')}
                  className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                    visibilityMode === 'VISIBLE_NOW'
                      ? 'border-brand-primary bg-brand-primary text-white'
                      : 'border-brand-primary/20 bg-surface text-text-main hover:bg-surface-soft'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Hiển thị ngay</span>
                </button>

                <button
                  type="button"
                  onClick={() => setVisibilityMode('SCHEDULED')}
                  className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                    visibilityMode === 'SCHEDULED'
                      ? 'border-brand-primary bg-brand-primary text-white'
                      : 'border-brand-primary/20 bg-surface text-text-main hover:bg-surface-soft'
                  }`}
                >
                  <CalendarClock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Hẹn lịch sự kiện</span>
                </button>

                <button
                  type="button"
                  onClick={() => setVisibilityMode('HIDDEN')}
                  className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                    visibilityMode === 'HIDDEN'
                      ? 'border-brand-primary bg-brand-primary text-white'
                      : 'border-brand-primary/20 bg-surface text-text-main hover:bg-surface-soft'
                  }`}
                >
                  <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Đang ẩn</span>
                </button>

                <button
                  type="button"
                  onClick={() => setVisibilityMode('DRAFT')}
                  className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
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
                <div className="mt-4 grid gap-4 rounded-xl border border-amber-200 bg-amber-50/60 p-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="banner-startAt"
                      className="block text-xs font-semibold text-text-main"
                    >
                      Thời gian bắt đầu (UTC+7)
                    </label>
                    <input
                      id="banner-startAt"
                      type="datetime-local"
                      value={startLocal}
                      onChange={(event) => setStartLocal(event.target.value)}
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="banner-endAt"
                      className="block text-xs font-semibold text-text-main"
                    >
                      Thời gian kết thúc (Tùy chọn)
                    </label>
                    <input
                      id="banner-endAt"
                      type="datetime-local"
                      value={endLocal}
                      onChange={(event) => setEndLocal(event.target.value)}
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm"
                    />
                  </div>
                </div>
              ) : null}
            </>
          ) : (
            <div className="mt-3 grid gap-4 rounded-xl border border-brand-primary/15 bg-surface-soft/55 p-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="banner-startAt"
                  className="block text-xs font-semibold text-text-main"
                >
                  Đề xuất thời gian bắt đầu (Tùy chọn — UTC+7)
                </label>
                <input
                  id="banner-startAt"
                  type="datetime-local"
                  disabled={isLockedForEditor}
                  value={startLocal}
                  onChange={(event) => setStartLocal(event.target.value)}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm disabled:opacity-60"
                />
              </div>
              <div>
                <label
                  htmlFor="banner-endAt"
                  className="block text-xs font-semibold text-text-main"
                >
                  Thời gian kết thúc dự kiến (Tùy chọn — UTC+7)
                </label>
                <input
                  id="banner-endAt"
                  type="datetime-local"
                  disabled={isLockedForEditor}
                  value={endLocal}
                  onChange={(event) => setEndLocal(event.target.value)}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm disabled:opacity-60"
                />
              </div>
            </div>
          )}
        </section>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <Link
            href="/banners"
            className="inline-flex min-h-11 items-center rounded-xl border border-brand-primary/20 px-5 text-sm font-semibold text-text-main hover:bg-surface-soft"
          >
            Hủy
          </Link>
          {isAdmin ? (
            <Button
              type="submit"
              disabled={saving || Boolean(uploadingSlot)}
              className="min-h-11 gap-2 px-6"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {saving
                  ? 'Đang lưu...'
                  : mode === 'create'
                    ? 'Lưu & Hiển thị Banner'
                    : 'Cập nhật Banner'}
              </span>
            </Button>
          ) : !isLockedForEditor ? (
            <>
              <button
                type="submit"
                name="intent"
                value="draft"
                disabled={saving || Boolean(uploadingSlot)}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-brand-primary/25 bg-surface px-4 text-sm font-semibold text-brand-primary hover:bg-surface-soft disabled:opacity-60"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>Lưu nháp</span>
              </button>
              <Button
                type="submit"
                name="intent"
                value="submit_review"
                disabled={saving || Boolean(uploadingSlot)}
                className="min-h-11 gap-2 px-6"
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
      </div>

      {/* Cột phải: Live Preview PC (2 nút) <-> Mobile (1 nút) */}
      <aside className="rounded-2xl border border-brand-primary/15 bg-surface p-5 shadow-sm xl:sticky xl:top-24 xl:col-span-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-primary/10 pb-3">
          <h2 className="text-sm font-bold text-brand-primary">Xem trước trực tiếp</h2>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-brand-primary/15 bg-surface-soft p-0.5">
              <button
                type="button"
                onClick={() => setPreviewDevice('PC')}
                className={`inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-md px-2.5 text-xs font-semibold ${
                  previewDevice === 'PC'
                    ? 'bg-brand-primary text-white'
                    : 'text-text-main/75 hover:text-brand-primary'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                <span>PC (2 nút)</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('MOBILE')}
                className={`inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-md px-2.5 text-xs font-semibold ${
                  previewDevice === 'MOBILE'
                    ? 'bg-brand-primary text-white'
                    : 'text-text-main/75 hover:text-brand-primary'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mobile (1 nút)</span>
              </button>
            </div>

            <div className="inline-flex rounded-lg border border-brand-primary/15 bg-surface-soft p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setPreviewLocale('vi')}
                className={`min-h-9 cursor-pointer rounded-md px-2.5 ${
                  previewLocale === 'vi' ? 'bg-brand-secondary text-white' : 'text-text-main/75'
                }`}
              >
                VI
              </button>
              <button
                type="button"
                onClick={() => setPreviewLocale('en')}
                className={`min-h-9 cursor-pointer rounded-md px-2.5 ${
                  previewLocale === 'en' ? 'bg-brand-secondary text-white' : 'text-text-main/75'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-surface-soft/75 p-3">
          <div
            className={`relative overflow-hidden rounded-xl border border-brand-primary/15 ${
              displayMode === 'IMAGE_ONLY' ? 'bg-brand-primary' : 'bg-surface-soft'
            } ${
              previewDevice === 'MOBILE'
                ? displayMode === 'IMAGE_ONLY'
                  ? 'mx-auto aspect-[4/3] max-w-[300px]'
                  : 'mx-auto aspect-[4/5] max-w-[300px]'
                : 'aspect-video w-full'
            }`}
          >
            {previewImageSrc ? (
              <>
                {displayMode === 'IMAGE_ONLY' ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewImageSrc}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-75 blur-xl saturate-125"
                    />
                    <div
                      className="pointer-events-none absolute inset-0 bg-brand-primary/45"
                      aria-hidden="true"
                    />
                  </>
                ) : null}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewImageSrc}
                  alt={previewTitle}
                  className={`relative z-10 h-full w-full ${
                    displayMode === 'IMAGE_ONLY' &&
                    (previewDevice === 'PC' || !hasMobilePreviewImage)
                      ? 'object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.45)]'
                      : 'object-cover'
                  }`}
                />
              </>
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-surface-soft p-4 text-center text-xs text-text-main/60">
                <ImageIcon className="mb-2 h-8 w-8 text-brand-primary/35" aria-hidden="true" />
                <span>Chưa chọn ảnh để xem trước</span>
              </div>
            )}

            {displayMode === 'IMAGE_WITH_OVERLAY' ? (
              <div
                className={`absolute inset-0 z-20 flex flex-col justify-center bg-gradient-to-r from-brand-primary/90 via-brand-primary/65 to-brand-primary/35 p-5 ${
                  textAlign === 'CENTER' ? 'items-center text-center' : 'items-start text-left'
                }`}
              >
                {previewBadge ? (
                  <span className="inline-flex items-center rounded-full border border-brand-accent/60 bg-brand-accent/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                    {previewBadge}
                  </span>
                ) : null}

                <p className="mt-2 line-clamp-2 text-lg font-bold leading-snug text-white">
                  {previewTitle}
                </p>

                {previewSubtitle ? (
                  <p className="mt-1.5 line-clamp-2 max-w-md text-xs leading-relaxed text-white/90">
                    {previewSubtitle}
                  </p>
                ) : null}

                {(previewPrimaryCta || (previewDevice === 'PC' && previewSecondaryCta)) ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {previewPrimaryCta ? (
                      <span className="inline-flex min-h-9 items-center rounded-lg bg-brand-accent px-3.5 text-xs font-semibold text-brand-primary">
                        {previewPrimaryCta}
                      </span>
                    ) : null}
                    {previewDevice === 'PC' && previewSecondaryCta ? (
                      <span className="inline-flex min-h-9 items-center rounded-lg border border-white/45 bg-white/15 px-3.5 text-xs font-semibold text-white">
                        {previewSecondaryCta}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="pointer-events-none absolute right-2.5 bottom-2.5 z-20 rounded-md bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white">
                Không cắt chữ • Nền mờ tự động
              </div>
            )}
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-text-main/70">
          {displayMode === 'IMAGE_WITH_OVERLAY'
            ? previewDevice === 'MOBILE'
              ? 'Trên điện thoại, Banner tự ẩn nút phụ để giữ bố cục thoáng và chỉ hiển thị 1 nút CTA chính.'
              : 'Trên PC/Laptop, Banner hiển thị đầy đủ cả nút chính và nút phụ (nếu có).'
            : 'Chế độ Poster giữ nguyên 100% ảnh & chữ thiết kế gốc, tự thêm nền mờ đồng tông nếu ảnh lệch tỉ lệ khung màn hình.'}
        </p>
      </aside>
    </form>
  );
}
