'use client';

import {
  ArchiveRestore,
  ClipboardCheck,
  ExternalLink,
  ImagePlus,
  Link2,
  Loader2,
  Plus,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import { type ChangeEvent, type FormEvent, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  type AboutCoreValueItem,
  type AboutFutureItem,
  type AboutFutureLinkType,
  type AboutPage,
  type AboutStatItem,
  DEFAULT_ABOUT_PAGE,
  UpdateAboutPageRequestSchema,
} from '@hungphu/shared';
import { Button } from '@hungphu/ui';
import { useAdminSession } from '@/components/AdminSessionProvider';
import { FormSkeleton } from '@/components/ui/Skeletons';
import {
  ContentReviewModal,
  type ContentReviewTarget,
} from '@/components/workflow/ContentReviewModal';
import {
  SubmitReviewModal,
  type SubmitReviewTarget,
} from '@/components/workflow/SubmitReviewModal';
import { WorkflowAlertBanner } from '@/components/workflow/workflow-ui';
import { ApiError, apiFetch } from '@/lib/api-client';
import { uploadSingleImage } from '@/lib/cloudinary-upload';
import { usePageTitle } from '@/lib/use-page-title';
import { formatVnDateTime } from '@/lib/vn-datetime';

const WEB_PUBLIC_BASE_URL = (process.env.NEXT_PUBLIC_WEB_URL ?? 'http://localhost:3000').replace(
  /\/+$/,
  ''
);

const LINK_TYPE_OPTIONS: Array<{ value: AboutFutureLinkType; label: string }> = [
  { value: 'NONE', label: 'Không gắn link' },
  { value: 'HOTEL_SETTING', label: 'Dùng link Khách sạn ở Cài đặt' },
  { value: 'CONTACT', label: 'Mở trang Liên hệ' },
];

export default function AdminAboutPage() {
  usePageTitle('Trang Giới thiệu');
  const { user } = useAdminSession();
  const isAdmin = user.role === 'ADMIN';

  const [aboutMeta, setAboutMeta] = useState<AboutPage | null>(null);
  const [reviewTarget, setReviewTarget] = useState<ContentReviewTarget | null>(null);
  const [submitTarget, setSubmitTarget] = useState<SubmitReviewTarget | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<'hero' | 'story' | null>(null);
  const [showHeroUrlInput, setShowHeroUrlInput] = useState(false);
  const [showStoryUrlInput, setShowStoryUrlInput] = useState(false);

  const [heroImageUrl, setHeroImageUrl] = useState(DEFAULT_ABOUT_PAGE.heroImageUrl);
  const [heroTitleVi, setHeroTitleVi] = useState(DEFAULT_ABOUT_PAGE.heroTitleVi);
  const [heroTitleEn, setHeroTitleEn] = useState(DEFAULT_ABOUT_PAGE.heroTitleEn);
  const [heroSubtitleVi, setHeroSubtitleVi] = useState(DEFAULT_ABOUT_PAGE.heroSubtitleVi);
  const [heroSubtitleEn, setHeroSubtitleEn] = useState(DEFAULT_ABOUT_PAGE.heroSubtitleEn);

  const [storyTitleVi, setStoryTitleVi] = useState(DEFAULT_ABOUT_PAGE.storyTitleVi);
  const [storyTitleEn, setStoryTitleEn] = useState(DEFAULT_ABOUT_PAGE.storyTitleEn);
  const [storyContentVi, setStoryContentVi] = useState(DEFAULT_ABOUT_PAGE.storyContentVi);
  const [storyContentEn, setStoryContentEn] = useState(DEFAULT_ABOUT_PAGE.storyContentEn);
  const [storyImageUrl, setStoryImageUrl] = useState(DEFAULT_ABOUT_PAGE.storyImageUrl);
  const [stats, setStats] = useState<AboutStatItem[]>(DEFAULT_ABOUT_PAGE.stats);

  const [visionTitleVi, setVisionTitleVi] = useState(DEFAULT_ABOUT_PAGE.visionTitleVi);
  const [visionTitleEn, setVisionTitleEn] = useState(DEFAULT_ABOUT_PAGE.visionTitleEn);
  const [visionBodyVi, setVisionBodyVi] = useState(DEFAULT_ABOUT_PAGE.visionBodyVi);
  const [visionBodyEn, setVisionBodyEn] = useState(DEFAULT_ABOUT_PAGE.visionBodyEn);

  const [missionTitleVi, setMissionTitleVi] = useState(DEFAULT_ABOUT_PAGE.missionTitleVi);
  const [missionTitleEn, setMissionTitleEn] = useState(DEFAULT_ABOUT_PAGE.missionTitleEn);
  const [missionBodyVi, setMissionBodyVi] = useState(DEFAULT_ABOUT_PAGE.missionBodyVi);
  const [missionBodyEn, setMissionBodyEn] = useState(DEFAULT_ABOUT_PAGE.missionBodyEn);

  const [coreValues, setCoreValues] = useState<AboutCoreValueItem[]>(DEFAULT_ABOUT_PAGE.coreValues);
  const [futurePlans, setFuturePlans] = useState<AboutFutureItem[]>(DEFAULT_ABOUT_PAGE.futurePlans);

  const applyAboutData = useCallback(
    (data: AboutPage) => {
      setAboutMeta(data);
      const source = !isAdmin && data.pendingDraft ? data.pendingDraft : data;
      setHeroImageUrl(source.heroImageUrl);
      setHeroTitleVi(source.heroTitleVi);
      setHeroTitleEn(source.heroTitleEn);
      setHeroSubtitleVi(source.heroSubtitleVi);
      setHeroSubtitleEn(source.heroSubtitleEn);
      setStoryTitleVi(source.storyTitleVi);
      setStoryTitleEn(source.storyTitleEn);
      setStoryContentVi(source.storyContentVi);
      setStoryContentEn(source.storyContentEn);
      setStoryImageUrl(source.storyImageUrl);
      setStats(source.stats);
      setVisionTitleVi(source.visionTitleVi);
      setVisionTitleEn(source.visionTitleEn);
      setVisionBodyVi(source.visionBodyVi);
      setVisionBodyEn(source.visionBodyEn);
      setMissionTitleVi(source.missionTitleVi);
      setMissionTitleEn(source.missionTitleEn);
      setMissionBodyVi(source.missionBodyVi);
      setMissionBodyEn(source.missionBodyEn);
      setCoreValues(source.coreValues);
      setFuturePlans(source.futurePlans);
    },
    [isAdmin]
  );

  const loadAbout = useCallback(async () => {
    try {
      const data = await apiFetch<AboutPage>('/admin/about');
      applyAboutData(data);
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : 'Không thể tải dữ liệu Trang Giới thiệu.'
      );
    } finally {
      setLoading(false);
    }
  }, [applyAboutData]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const data = await apiFetch<AboutPage>('/admin/about');
        if (active) {
          applyAboutData(data);
        }
      } catch (error) {
        if (active) {
          toast.error(
            error instanceof ApiError ? error.message : 'Không thể tải dữ liệu Trang Giới thiệu.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [applyAboutData]);

  async function handleImageUpload(
    slot: 'hero' | 'story',
    event: ChangeEvent<HTMLInputElement>
  ): Promise<void> {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setUploadingSlot(slot);
    try {
      const uploadedUrl = await uploadSingleImage(file, { folder: 'hungphu/about' });
      if (slot === 'hero') {
        setHeroImageUrl(uploadedUrl);
      } else {
        setStoryImageUrl(uploadedUrl);
      }
      toast.success('Đã tối ưu và tải ảnh lên Cloudinary.');
    } catch (error) {
      if (error instanceof ApiError && error.status === 503) {
        if (slot === 'hero') setShowHeroUrlInput(true);
        else setShowStoryUrlInput(true);
        toast.error('Cloudinary chưa được cấu hình. Bạn có thể dán URL ảnh thủ công bên dưới.');
      } else {
        toast.error(error instanceof Error ? error.message : 'Tải ảnh thất bại.');
      }
    } finally {
      setUploadingSlot(null);
      event.target.value = '';
    }
  }

  function updateStat(index: number, patch: Partial<AboutStatItem>): void {
    setStats((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function addStat(): void {
    if (stats.length >= 4) return;
    setStats((prev) => [...prev, { value: '', labelVi: '', labelEn: '' }]);
  }

  function removeStat(index: number): void {
    if (stats.length <= 1) return;
    setStats((prev) => prev.filter((_, i) => i !== index));
  }

  function updateCoreValue(index: number, patch: Partial<AboutCoreValueItem>): void {
    setCoreValues((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function addCoreValue(): void {
    if (coreValues.length >= 6) return;
    setCoreValues((prev) => [
      ...prev,
      { titleVi: '', titleEn: '', descriptionVi: '', descriptionEn: '' },
    ]);
  }

  function removeCoreValue(index: number): void {
    if (coreValues.length <= 1) return;
    setCoreValues((prev) => prev.filter((_, i) => i !== index));
  }

  function updateFuturePlan(index: number, patch: Partial<AboutFutureItem>): void {
    setFuturePlans((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function addFuturePlan(): void {
    if (futurePlans.length >= 4) return;
    setFuturePlans((prev) => [
      ...prev,
      {
        titleVi: '',
        titleEn: '',
        descriptionVi: '',
        descriptionEn: '',
        statusLabelVi: 'Đang phát triển',
        statusLabelEn: 'In development',
        linkType: 'NONE',
      },
    ]);
  }

  function removeFuturePlan(index: number): void {
    setFuturePlans((prev) => prev.filter((_, i) => i !== index));
  }

  async function savePayloadAndMaybeSubmit(openSubmitAfter: boolean): Promise<void> {
    const parsed = UpdateAboutPageRequestSchema.safeParse({
      heroImageUrl,
      heroTitleVi,
      heroTitleEn,
      heroSubtitleVi,
      heroSubtitleEn,
      storyTitleVi,
      storyTitleEn,
      storyContentVi,
      storyContentEn,
      storyImageUrl,
      stats,
      visionTitleVi,
      visionTitleEn,
      visionBodyVi,
      visionBodyEn,
      missionTitleVi,
      missionTitleEn,
      missionBodyVi,
      missionBodyEn,
      coreValues,
      futurePlans,
    });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Nội dung Trang Giới thiệu chưa hợp lệ.');
      return;
    }

    setSaving(true);
    try {
      const updated = await apiFetch<AboutPage>('/admin/about', {
        method: 'PATCH',
        body: JSON.stringify(parsed.data),
      });
      applyAboutData(updated);
      if (isAdmin) {
        toast.success('Đã lưu nội dung Trang Giới thiệu và đồng bộ lên website.');
      } else if (openSubmitAfter) {
        setSubmitTarget({
          resourceType: 'ABOUT_DRAFT',
          id: 'default',
          titleVi: 'Bản cập nhật Trang Giới thiệu',
          proposedAt: updated.draftScheduledAt,
        });
      } else {
        toast.success('Đã lưu bản nháp Trang Giới thiệu.');
      }
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Lưu Trang Giới thiệu thất bại.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const submitterAction =
      ((event.nativeEvent as SubmitEvent | undefined)?.submitter as HTMLButtonElement | null)
        ?.value ?? 'save';
    await savePayloadAndMaybeSubmit(submitterAction === 'submit_review');
  }

  async function handleUnpublishDraft(): Promise<void> {
    setWithdrawing(true);
    try {
      const updated = await apiFetch<AboutPage>('/admin/about/unpublish', {
        method: 'POST',
      });
      applyAboutData(updated);
      toast.success(
        isAdmin
          ? 'Đã hủy hẹn áp dụng / chuyển bản sửa về Nháp.'
          : 'Đã thu hồi bản sửa chờ duyệt về Nháp.'
      );
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không thể chuyển về Nháp.');
    } finally {
      setWithdrawing(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="h-8 w-56 rounded-lg bg-surface-soft" />
          <div className="h-4 w-80 rounded bg-surface-soft" />
        </div>
        <FormSkeleton />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-primary">
            Trang Giới thiệu
          </h1>
          <p className="mt-1 text-sm text-text-main/75">
            Chỉnh sửa nội dung song ngữ Việt – Anh, hình ảnh, chỉ số quy mô và định hướng mở rộng
            cho trang <code className="font-mono text-xs">/vi/gioi-thieu</code> &amp;{' '}
            <code className="font-mono text-xs">/en/about</code>.
          </p>
        </div>

        <a
          href={`${WEB_PUBLIC_BASE_URL}/vi/gioi-thieu`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-brand-primary/25 bg-surface px-4 text-sm font-medium text-brand-primary transition-colors hover:bg-surface-soft"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          <span>Xem trên Web</span>
        </a>
      </div>

      {aboutMeta?.draftStatus ? (
        <WorkflowAlertBanner
          status={aboutMeta.draftStatus}
          rejectionReason={aboutMeta.draftRejectionReason}
          autoReturnedReason={aboutMeta.draftAutoReturnedReason}
          reviewExpiresAt={aboutMeta.draftReviewExpiresAt}
          proposedAt={aboutMeta.draftScheduledAt}
        />
      ) : null}

      {aboutMeta?.pendingDraft ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-secondary/25 bg-blue-50/75 px-4 py-3 text-xs text-brand-secondary">
          <div className="space-y-0.5">
            <p className="font-semibold">
              {aboutMeta.draftApprovedToApplyAt
                ? `Bản cập nhật Trang Giới thiệu đã được duyệt và hẹn áp dụng lúc ${formatVnDateTime(aboutMeta.draftApprovedToApplyAt)} (UTC+7).`
                : `Đang có bản sửa nháp Trang Giới thiệu (${aboutMeta.draftUpdatedBy?.fullName ?? 'Nhân sự CMS'}) · Trạng thái: ${aboutMeta.draftStatus ?? 'DRAFT'}.`}
            </p>
            {!isAdmin ? (
              <p>
                Bạn đang chỉnh sửa trên bản nháp song song. Nội dung hiện tại trên website vẫn được giữ nguyên cho đến khi Quản lý duyệt.
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && aboutMeta.draftStatus === 'PENDING_REVIEW' ? (
              <button
                type="button"
                onClick={() =>
                  setReviewTarget({
                    resourceType: 'ABOUT_DRAFT',
                    id: 'default',
                    titleVi: 'Bản cập nhật Trang Giới thiệu',
                    authorName: aboutMeta.draftUpdatedBy?.fullName,
                    proposedAt: aboutMeta.draftScheduledAt,
                    reviewExpiresAt: aboutMeta.draftReviewExpiresAt,
                  })
                }
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-brand-secondary px-3.5 text-xs font-semibold text-white hover:bg-brand-secondary/90"
              >
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                <span>Duyệt bản sửa</span>
              </button>
            ) : null}

            {(isAdmin && aboutMeta.draftApprovedToApplyAt) ||
            (!isAdmin && aboutMeta.draftStatus === 'PENDING_REVIEW') ? (
              <button
                type="button"
                disabled={withdrawing}
                onClick={() => void handleUnpublishDraft()}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
              >
                <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
                <span>{isAdmin ? 'Hủy hẹn áp dụng' : 'Thu hồi chờ duyệt'}</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <form onSubmit={(event) => void handleSubmit(event)} className="space-y-6">
        {/* 1. Khối Mở đầu */}
        <section className="space-y-5 rounded-2xl border border-brand-primary/12 bg-surface p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-brand-primary">1. Khối Mở đầu (Hero)</h2>

          <div className="grid gap-5 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-5">
              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-brand-primary/15 bg-surface-soft">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={heroImageUrl || '/images/hung-phu-urban.webp'}
                  alt="Ảnh nền Hero Giới thiệu"
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-brand-primary/25 bg-surface px-4 text-sm font-medium text-brand-primary transition-colors hover:bg-surface-soft">
                  {uploadingSlot === 'hero' ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{uploadingSlot === 'hero' ? 'Đang tải...' : 'Tải ảnh Hero'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(event) => void handleImageUpload('hero', event)}
                    disabled={uploadingSlot !== null}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setShowHeroUrlInput((prev) => !prev)}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-brand-secondary hover:bg-surface-soft"
                >
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                  <span>{showHeroUrlInput ? 'Ẩn URL ảnh' : 'Nhập URL thủ công'}</span>
                </button>
              </div>

              {showHeroUrlInput ? (
                <input
                  type="text"
                  value={heroImageUrl}
                  onChange={(event) => setHeroImageUrl(event.target.value)}
                  placeholder="/images/hung-phu-urban.webp hoặc https://res.cloudinary.com/..."
                  className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-text-main">
                  Tiêu đề lớn (Tiếng Việt)
                </label>
                <input
                  type="text"
                  required
                  value={heroTitleVi}
                  onChange={(event) => setHeroTitleVi(event.target.value)}
                  className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-text-main">
                  Tiêu đề lớn (Tiếng Anh)
                </label>
                <input
                  type="text"
                  required
                  value={heroTitleEn}
                  onChange={(event) => setHeroTitleEn(event.target.value)}
                  className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-text-main">
                  Đoạn dẫn nhập (Tiếng Việt)
                </label>
                <textarea
                  rows={3}
                  required
                  value={heroSubtitleVi}
                  onChange={(event) => setHeroSubtitleVi(event.target.value)}
                  className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-text-main">
                  Đoạn dẫn nhập (Tiếng Anh)
                </label>
                <textarea
                  rows={3}
                  required
                  value={heroSubtitleEn}
                  onChange={(event) => setHeroSubtitleEn(event.target.value)}
                  className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 2. Câu chuyện & Chỉ số Khu đô thị */}
        <section className="space-y-5 rounded-2xl border border-brand-primary/12 bg-surface p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-brand-primary">
            2. Câu chuyện, Ảnh Tòa nhà &amp; Chỉ số nổi bật
          </h2>

          <div className="grid gap-5 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-5">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-brand-primary/15 bg-surface-soft">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={storyImageUrl || '/images/hung-phu-building.jpg'}
                  alt="Ảnh tòa nhà thương mại Hưng Phú"
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-brand-primary/25 bg-surface px-4 text-sm font-medium text-brand-primary transition-colors hover:bg-surface-soft">
                  {uploadingSlot === 'story' ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{uploadingSlot === 'story' ? 'Đang tải...' : 'Tải ảnh Tòa nhà'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(event) => void handleImageUpload('story', event)}
                    disabled={uploadingSlot !== null}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setShowStoryUrlInput((prev) => !prev)}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-brand-secondary hover:bg-surface-soft"
                >
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                  <span>{showStoryUrlInput ? 'Ẩn URL ảnh' : 'Nhập URL thủ công'}</span>
                </button>
              </div>

              {showStoryUrlInput ? (
                <input
                  type="text"
                  value={storyImageUrl}
                  onChange={(event) => setStoryImageUrl(event.target.value)}
                  placeholder="/images/hung-phu-building.jpg hoặc https://res.cloudinary.com/..."
                  className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              ) : null}
            </div>

            <div className="space-y-4 lg:col-span-7">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-text-main">
                    Tiêu đề câu chuyện (VI)
                  </label>
                  <input
                    type="text"
                    required
                    value={storyTitleVi}
                    onChange={(event) => setStoryTitleVi(event.target.value)}
                    className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-text-main">
                    Tiêu đề câu chuyện (EN)
                  </label>
                  <input
                    type="text"
                    required
                    value={storyTitleEn}
                    onChange={(event) => setStoryTitleEn(event.target.value)}
                    className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-text-main">
                    Nội dung (VI — nhấn Enter 2 lần để tách đoạn)
                  </label>
                  <textarea
                    rows={6}
                    required
                    value={storyContentVi}
                    onChange={(event) => setStoryContentVi(event.target.value)}
                    className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-text-main">
                    Nội dung (EN — tách đoạn bằng dòng trống)
                  </label>
                  <textarea
                    rows={6}
                    required
                    value={storyContentEn}
                    onChange={(event) => setStoryContentEn(event.target.value)}
                    className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Danh sách 1-4 chỉ số */}
          <div className="space-y-3 border-t border-brand-primary/10 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-brand-primary">
                Chỉ số nổi bật ({stats.length}/4)
              </p>
              <button
                type="button"
                disabled={stats.length >= 4}
                onClick={addStat}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/25 px-3.5 text-xs font-semibold text-brand-primary hover:bg-surface-soft disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Thêm chỉ số</span>
              </button>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {stats.map((stat, index) => (
                <div
                  key={index}
                  className="flex flex-col gap-2.5 rounded-xl border border-brand-primary/15 bg-surface-soft/50 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-brand-primary">
                      Chỉ số #{index + 1}
                    </span>
                    <button
                      type="button"
                      disabled={stats.length <= 1}
                      onClick={() => removeStat(index)}
                      aria-label={`Xóa chỉ số ${index + 1}`}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <input
                    type="text"
                    required
                    placeholder="Giá trị (vd: 11,25 ha)"
                    value={stat.value}
                    onChange={(event) => updateStat(index, { value: event.target.value })}
                    className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm font-semibold text-brand-primary focus:border-brand-primary focus:outline-none"
                  />
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      placeholder="Nhãn tiếng Việt"
                      value={stat.labelVi}
                      onChange={(event) => updateStat(index, { labelVi: event.target.value })}
                      className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Nhãn tiếng Anh"
                      value={stat.labelEn}
                      onChange={(event) => updateStat(index, { labelEn: event.target.value })}
                      className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Tầm nhìn, Sứ mệnh & Giá trị cốt lõi */}
        <section className="space-y-5 rounded-2xl border border-brand-primary/12 bg-surface p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-brand-primary">
            3. Tầm nhìn, Sứ mệnh &amp; Giá trị vận hành
          </h2>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-xl border border-brand-primary/15 bg-surface-soft/45 p-4">
              <p className="text-sm font-semibold text-brand-primary">Tầm nhìn</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Tiêu đề (VI)"
                  value={visionTitleVi}
                  onChange={(event) => setVisionTitleVi(event.target.value)}
                  className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="Tiêu đề (EN)"
                  value={visionTitleEn}
                  onChange={(event) => setVisionTitleEn(event.target.value)}
                  className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>
              <textarea
                rows={3}
                required
                placeholder="Nội dung Tầm nhìn (VI)"
                value={visionBodyVi}
                onChange={(event) => setVisionBodyVi(event.target.value)}
                className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
              <textarea
                rows={3}
                required
                placeholder="Nội dung Tầm nhìn (EN)"
                value={visionBodyEn}
                onChange={(event) => setVisionBodyEn(event.target.value)}
                className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>

            <div className="space-y-3 rounded-xl border border-brand-primary/15 bg-surface-soft/45 p-4">
              <p className="text-sm font-semibold text-brand-primary">Sứ mệnh</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Tiêu đề (VI)"
                  value={missionTitleVi}
                  onChange={(event) => setMissionTitleVi(event.target.value)}
                  className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="Tiêu đề (EN)"
                  value={missionTitleEn}
                  onChange={(event) => setMissionTitleEn(event.target.value)}
                  className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>
              <textarea
                rows={3}
                required
                placeholder="Nội dung Sứ mệnh (VI)"
                value={missionBodyVi}
                onChange={(event) => setMissionBodyVi(event.target.value)}
                className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
              <textarea
                rows={3}
                required
                placeholder="Nội dung Sứ mệnh (EN)"
                value={missionBodyEn}
                onChange={(event) => setMissionBodyEn(event.target.value)}
                className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-brand-primary/10 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-brand-primary">
                Giá trị vận hành ({coreValues.length}/6)
              </p>
              <button
                type="button"
                disabled={coreValues.length >= 6}
                onClick={addCoreValue}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/25 px-3.5 text-xs font-semibold text-brand-primary hover:bg-surface-soft disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Thêm giá trị</span>
              </button>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {coreValues.map((val, index) => (
                <div
                  key={index}
                  className="space-y-2.5 rounded-xl border border-brand-primary/15 bg-surface-soft/50 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-brand-primary">
                      Giá trị #{index + 1}
                    </span>
                    <button
                      type="button"
                      disabled={coreValues.length <= 1}
                      onClick={() => removeCoreValue(index)}
                      aria-label={`Xóa giá trị ${index + 1}`}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      placeholder="Tên giá trị (VI)"
                      value={val.titleVi}
                      onChange={(event) => updateCoreValue(index, { titleVi: event.target.value })}
                      className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm font-medium text-text-main focus:border-brand-primary focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Tên giá trị (EN)"
                      value={val.titleEn}
                      onChange={(event) => updateCoreValue(index, { titleEn: event.target.value })}
                      className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm font-medium text-text-main focus:border-brand-primary focus:outline-none"
                    />
                  </div>
                  <textarea
                    rows={2}
                    required
                    placeholder="Mô tả (VI)"
                    value={val.descriptionVi}
                    onChange={(event) =>
                      updateCoreValue(index, { descriptionVi: event.target.value })
                    }
                    className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                  />
                  <textarea
                    rows={2}
                    required
                    placeholder="Mô tả (EN)"
                    value={val.descriptionEn}
                    onChange={(event) =>
                      updateCoreValue(index, { descriptionEn: event.target.value })
                    }
                    className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Định hướng mở rộng */}
        <section className="space-y-4 rounded-2xl border border-brand-primary/12 bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-brand-primary">
                4. Liên kết dịch vụ &amp; Định hướng mở rộng ({futurePlans.length}/4)
              </h2>
              <p className="mt-0.5 text-xs text-text-main/70">
                Giới thiệu mảng sắp mở rộng (như Du lịch &amp; Lữ hành) và đơn vị đối tác liên kết
                (Khách sạn đang hoạt động thuộc công ty khác, có website riêng). Nếu chọn{' '}
                <em>Dùng link Khách sạn ở Cài đặt</em>, nút xem website sẽ tự động bật khi đã nhập
                địa chỉ website khách sạn tại mục Cài đặt thông tin.
              </p>
            </div>
            <button
              type="button"
              disabled={futurePlans.length >= 4}
              onClick={addFuturePlan}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/25 px-3.5 text-xs font-semibold text-brand-primary hover:bg-surface-soft disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Thêm định hướng</span>
            </button>
          </div>

          {futurePlans.length === 0 ? (
            <p className="rounded-xl border border-dashed border-brand-primary/20 bg-surface-soft/40 px-4 py-6 text-center text-sm text-text-main/70">
              Chưa có mục định hướng mở rộng nào. Bấm &ldquo;Thêm định hướng&rdquo; nếu muốn hiển thị
              trên trang Giới thiệu.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {futurePlans.map((plan, index) => (
                <div
                  key={index}
                  className="space-y-2.5 rounded-xl border border-brand-primary/15 bg-surface-soft/50 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-brand-primary">
                      Định hướng #{index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFuturePlan(index)}
                      aria-label={`Xóa định hướng ${index + 1}`}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      placeholder="Tiêu đề (VI)"
                      value={plan.titleVi}
                      onChange={(event) => updateFuturePlan(index, { titleVi: event.target.value })}
                      className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm font-medium text-text-main focus:border-brand-primary focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Tiêu đề (EN)"
                      value={plan.titleEn}
                      onChange={(event) => updateFuturePlan(index, { titleEn: event.target.value })}
                      className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm font-medium text-text-main focus:border-brand-primary focus:outline-none"
                    />
                  </div>

                  <textarea
                    rows={2}
                    required
                    placeholder="Mô tả (VI)"
                    value={plan.descriptionVi}
                    onChange={(event) =>
                      updateFuturePlan(index, { descriptionVi: event.target.value })
                    }
                    className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                  />
                  <textarea
                    rows={2}
                    required
                    placeholder="Mô tả (EN)"
                    value={plan.descriptionEn}
                    onChange={(event) =>
                      updateFuturePlan(index, { descriptionEn: event.target.value })
                    }
                    className="w-full rounded-xl border border-brand-primary/20 bg-surface p-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                  />

                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      placeholder="Trạng thái (VI)"
                      value={plan.statusLabelVi}
                      onChange={(event) =>
                        updateFuturePlan(index, { statusLabelVi: event.target.value })
                      }
                      className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Trạng thái (EN)"
                      value={plan.statusLabelEn}
                      onChange={(event) =>
                        updateFuturePlan(index, { statusLabelEn: event.target.value })
                      }
                      className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-text-main/75">
                      Kiểu liên kết
                    </label>
                    <select
                      value={plan.linkType}
                      onChange={(event) =>
                        updateFuturePlan(index, {
                          linkType: event.target.value as AboutFutureLinkType,
                        })
                      }
                      className="min-h-11 w-full cursor-pointer rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                    >
                      {LINK_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Thanh hành động */}
        <div className="flex flex-wrap items-center justify-end gap-3">
          <a
            href={`${WEB_PUBLIC_BASE_URL}/vi/gioi-thieu`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-brand-primary/25 bg-surface px-4 text-sm font-medium text-brand-primary transition-colors hover:bg-surface-soft"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            <span>Xem trên Web</span>
          </a>

          {isAdmin ? (
            <Button type="submit" disabled={saving || uploadingSlot !== null} className="min-h-11">
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{saving ? 'Đang lưu...' : 'Lưu & Áp dụng ngay'}</span>
            </Button>
          ) : (
            <>
              <button
                type="submit"
                name="intent"
                value="save_draft"
                disabled={saving || uploadingSlot !== null}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-brand-primary/25 bg-surface px-4 text-sm font-semibold text-brand-primary hover:bg-surface-soft disabled:opacity-50"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>Lưu nháp</span>
              </button>
              <Button
                type="submit"
                name="intent"
                value="submit_review"
                disabled={saving || uploadingSlot !== null}
                className="min-h-11 gap-2"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Gửi chờ duyệt</span>
              </Button>
            </>
          )}
        </div>
      </form>

      <ContentReviewModal
        target={reviewTarget}
        onClose={() => setReviewTarget(null)}
        onCompleted={() => {
          void loadAbout();
        }}
      />

      <SubmitReviewModal
        target={submitTarget}
        onClose={() => setSubmitTarget(null)}
        onSubmitted={() => {
          void loadAbout();
        }}
      />
    </div>
  );
}
