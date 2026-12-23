'use client';

import {
  AlertTriangle,
  ArrowRight,
  Building2,
  ClipboardCheck,
  Clock,
  Eye,
  FileCheck2,
  FileText,
  GalleryHorizontal,
  Loader2,
  Mail,
  UserCog,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import type {
  DashboardPendingItem,
  DashboardPendingKind,
  DashboardSummaryResponse,
  PostWithRelations,
} from '@hungphu/shared';
import { useAdminSession } from '@/components/AdminSessionProvider';
import { PostQuickViewModal } from '@/components/posts/PostQuickViewModal';
import { PostReviewDiffModal } from '@/components/posts/PostReviewDiffModal';
import { CardSkeleton } from '@/components/ui/Skeletons';
import {
  ContentReviewModal,
  type ContentReviewTarget,
  type ReviewResourceType,
} from '@/components/workflow/ContentReviewModal';
import { ApiError, apiFetch } from '@/lib/api-client';
import { usePageTitle } from '@/lib/use-page-title';
import { formatVnShortDateTime } from '@/lib/vn-datetime';

const PENDING_KIND_BADGE: Record<
  DashboardPendingKind,
  { label: string; className: string; href: string }
> = {
  POST: {
    label: 'Bài viết mới',
    className: 'bg-amber-100 text-amber-900',
    href: '/posts',
  },
  DRAFT: {
    label: 'Bản sửa bài viết',
    className: 'bg-blue-100 text-brand-secondary',
    href: '/posts',
  },
  BRAND: {
    label: 'Hệ sinh thái',
    className: 'bg-emerald-100 text-brand-primary',
    href: '/ecosystems',
  },
  BANNER: {
    label: 'Banner Trang chủ',
    className: 'bg-purple-100 text-purple-900',
    href: '/banners',
  },
  JOB: {
    label: 'Tuyển dụng',
    className: 'bg-cyan-100 text-cyan-900',
    href: '/careers',
  },
  ABOUT_DRAFT: {
    label: 'Trang Giới thiệu',
    className: 'bg-indigo-100 text-indigo-900',
    href: '/about',
  },
};

export default function AdminDashboardPage() {
  usePageTitle('Tổng quan');
  const { user } = useAdminSession();
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingPostId, setLoadingPostId] = useState<string | null>(null);
  const [previewTarget, setPreviewTarget] = useState<PostWithRelations | null>(null);
  const [reviewTarget, setReviewTarget] = useState<PostWithRelations | null>(null);
  const [contentReviewTarget, setContentReviewTarget] =
    useState<ContentReviewTarget | null>(null);

  const refreshSummary = useCallback(async (): Promise<void> => {
    try {
      const data = await apiFetch<DashboardSummaryResponse>('/admin/dashboard/summary');
      setSummary(data);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không thể tải số liệu tổng quan.');
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function initSummary(): Promise<void> {
      try {
        const data = await apiFetch<DashboardSummaryResponse>('/admin/dashboard/summary');
        if (active) {
          setSummary(data);
        }
      } catch (error) {
        if (active) {
          toast.error(
            error instanceof ApiError ? error.message : 'Không thể tải số liệu tổng quan.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void initSummary();
    return () => {
      active = false;
    };
  }, []);

  async function openPendingPost(postId: string, mode: 'PREVIEW' | 'REVIEW'): Promise<void> {
    setLoadingPostId(postId);
    try {
      const post = await apiFetch<PostWithRelations>(`/admin/posts/${postId}`);
      if (mode === 'PREVIEW') {
        setPreviewTarget(post);
      } else {
        setReviewTarget(post);
      }
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không thể tải bài viết.');
    } finally {
      setLoadingPostId(null);
    }
  }

  function openGenericReview(item: DashboardPendingItem): void {
    if (item.kind === 'POST' || item.kind === 'DRAFT') {
      void openPendingPost(item.postId, 'REVIEW');
      return;
    }
    const map: Record<
      Exclude<DashboardPendingKind, 'POST' | 'DRAFT'>,
      ReviewResourceType
    > = {
      BRAND: 'BRAND',
      BANNER: 'BANNER',
      JOB: 'JOB',
      ABOUT_DRAFT: 'ABOUT_DRAFT',
    };
    setContentReviewTarget({
      resourceType: map[item.kind],
      id: item.entityId,
      titleVi: item.titleVi,
      titleEn: item.titleEn,
      authorName: item.authorName,
      proposedAt: item.scheduledAt,
      reviewExpiresAt: item.reviewExpiresAt,
    });
  }

  function handlePostUpdated(updated: PostWithRelations): void {
    setPreviewTarget((prev) => (prev?.id === updated.id ? updated : prev));
    void refreshSummary();
  }

  const isAdmin = user.role === 'ADMIN';

  const quickActions = [
    {
      href: '/banners',
      title: 'Quản lý Banner',
      description: 'Cập nhật slider Trang chủ, chọn chế độ có chữ đè hoặc ảnh thiết kế sẵn và hẹn lịch.',
      icon: GalleryHorizontal,
      visible: true,
    },
    {
      href: '/ecosystems',
      title: 'Quản lý Hệ sinh thái',
      description: 'Cập nhật mô tả song ngữ Việt / Anh, ảnh đại diện 4:3, thứ tự và trạng thái hiển thị.',
      icon: Building2,
      visible: true,
    },
    {
      href: '/posts',
      title: 'Quản lý Bài viết',
      description: 'Soạn thảo tin tức song ngữ, gửi chờ duyệt và lên lịch xuất bản lên trang công khai.',
      icon: FileText,
      visible: true,
    },
    {
      href: '/contacts',
      title: 'Quản lý Liên hệ',
      description: 'Theo dõi yêu cầu tư vấn từ khách hàng, đánh dấu đã xử lý hoặc gửi lại email thông báo.',
      icon: Mail,
      visible: true,
    },
    {
      href: '/users',
      title: 'Quản lý nhân viên',
      description: 'Mời nhân viên mới, gán vai trò Quản lý / Nhân viên và quản lý trạng thái tài khoản.',
      icon: Users,
      visible: isAdmin,
    },
    {
      href: '/profile',
      title: 'Hồ sơ cá nhân',
      description: 'Cập nhật họ tên, ảnh đại diện, số điện thoại và thông tin cá nhân.',
      icon: UserCog,
      visible: true,
    },
  ].filter((item) => item.visible);

  return (
    <>
      <div className="space-y-8">
        <header className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-brand-primary">
              Tổng quan hệ thống
            </h1>
            <p className="mt-1 text-sm text-text-main/75">
              {isAdmin
                ? 'Theo dõi toàn bộ trạng thái nội dung, hàng đợi chờ duyệt và nhân sự CMS.'
                : 'Theo dõi nhanh các đầu việc nội dung và bài viết của bạn trong CMS.'}
            </p>
          </div>
          <Link
            href="/posts/new"
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-primary/90"
          >
            <span>Viết bài mới</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </header>

        {loading ? (
          <CardSkeleton count={4} />
        ) : summary ? (
          <>
            {summary.scope === 'ADMIN' ? (
              <section
                aria-label="Chỉ số tổng quan quản trị"
                className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
              >
                <div className="rounded-2xl border border-brand-primary/12 bg-surface p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-text-main/60">
                      Hệ sinh thái
                    </span>
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
                      <Building2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-3 text-3xl font-bold text-brand-primary">
                    {summary.ecosystems?.total ?? 0}
                  </p>
                  <p className="mt-1.5 text-xs text-text-main/75">
                    {summary.ecosystems?.publicCount ?? 0} hiển thị ·{' '}
                    {summary.ecosystems?.scheduledCount ?? 0} hẹn giờ ·{' '}
                    {summary.ecosystems?.hiddenCount ?? 0} ẩn
                  </p>
                </div>

                <div className="rounded-2xl border border-amber-300/60 bg-surface p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-amber-900/80">
                      Chờ duyệt
                    </span>
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-900">
                      <Clock className="h-5 w-5" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-3 text-3xl font-bold text-amber-900">
                    {summary.pendingReview?.total ?? 0}
                  </p>
                  <p className="mt-1.5 text-xs text-text-main/75">
                    {summary.pendingReview?.pendingPosts ?? 0} bài ·{' '}
                    {summary.pendingReview?.pendingDrafts ?? 0} sửa bài ·{' '}
                    {(summary.pendingReview?.pendingBrands ?? 0) +
                      (summary.pendingReview?.pendingBanners ?? 0) +
                      (summary.pendingReview?.pendingJobs ?? 0) +
                      (summary.pendingReview?.pendingAboutDraft ?? 0)}{' '}
                    mục khác
                  </p>
                </div>

                <div className="rounded-2xl border border-brand-primary/12 bg-surface p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-text-main/60">
                      Bài viết công khai
                    </span>
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-secondary/10 text-brand-secondary">
                      <FileCheck2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-3 text-3xl font-bold text-brand-secondary">
                    {(summary.posts?.publishedCount ?? 0) + (summary.posts?.scheduledCount ?? 0)}
                  </p>
                  <p className="mt-1.5 text-xs text-text-main/75">
                    {summary.posts?.publishedCount ?? 0} đã đăng ·{' '}
                    {summary.posts?.scheduledCount ?? 0} đang lên lịch
                  </p>
                </div>

                <div className="rounded-2xl border border-brand-primary/12 bg-surface p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-text-main/60">
                      Nhân sự CMS
                    </span>
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-accent/25 text-brand-primary">
                      <Users className="h-5 w-5" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-3 text-3xl font-bold text-brand-primary">
                    {summary.staff?.total ?? 0}
                  </p>
                  <p className="mt-1.5 text-xs text-text-main/75">
                    {summary.staff?.activeCount ?? 0} hoạt động ·{' '}
                    {summary.staff?.pendingActivationCount ?? 0} chờ kích hoạt
                  </p>
                </div>
              </section>
            ) : (
              <section
                aria-label="Chỉ số công việc của bạn"
                className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
              >
                {summary.myPosts ? (
                  <>
                    <div className="rounded-2xl border border-brand-primary/12 bg-surface p-5 shadow-sm">
                      <span className="text-xs font-semibold uppercase tracking-wide text-text-main/60">
                        Bài viết của tôi
                      </span>
                      <p className="mt-3 text-3xl font-bold text-brand-primary">
                        {summary.myPosts.total}
                      </p>
                      <p className="mt-1.5 text-xs text-text-main/75">
                        {summary.myPosts.publishedCount} đã xuất bản
                      </p>
                    </div>
                    <div className="rounded-2xl border border-amber-300/60 bg-surface p-5 shadow-sm">
                      <span className="text-xs font-semibold uppercase tracking-wide text-amber-900/80">
                        Đang chờ duyệt
                      </span>
                      <p className="mt-3 text-3xl font-bold text-amber-900">
                        {summary.myPosts.pendingCount}
                      </p>
                      <p className="mt-1.5 text-xs text-text-main/75">
                        Bao gồm bài mới và bản sửa
                      </p>
                    </div>
                    <div className="rounded-2xl border border-red-200 bg-surface p-5 shadow-sm">
                      <span className="text-xs font-semibold uppercase tracking-wide text-red-800/85">
                        Cần chỉnh sửa lại
                      </span>
                      <p className="mt-3 text-3xl font-bold text-red-700">
                        {summary.myPosts.rejectedCount}
                      </p>
                      <p className="mt-1.5 text-xs text-text-main/75">
                        Bài hoặc bản sửa bị từ chối
                      </p>
                    </div>
                    <div className="rounded-2xl border border-amber-300 bg-amber-50/60 p-5 shadow-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wide text-amber-900/85">
                          Quá hạn trả về Nháp
                        </span>
                        <AlertTriangle className="h-4 w-4 text-amber-700" aria-hidden="true" />
                      </div>
                      <p className="mt-3 text-3xl font-bold text-amber-900">
                        {summary.myPosts.autoReturnedCount}
                      </p>
                      <p className="mt-1.5 text-xs text-text-main/75">
                        Mục chờ duyệt quá giờ hoặc quá 72 giờ
                      </p>
                    </div>
                  </>
                ) : null}

                {summary.banners ? (
                  <div className="rounded-2xl border border-brand-primary/12 bg-surface p-5 shadow-sm">
                    <span className="text-xs font-semibold uppercase tracking-wide text-text-main/60">
                      Banner Trang chủ
                    </span>
                    <p className="mt-3 text-3xl font-bold text-brand-primary">
                      {summary.banners.total}
                    </p>
                    <p className="mt-1.5 text-xs text-text-main/75">
                      {summary.banners.publicCount} hiển thị · {summary.banners.scheduledCount} hẹn
                      lịch · {summary.banners.hiddenCount} ẩn
                    </p>
                  </div>
                ) : null}

                {summary.ecosystems ? (
                  <div className="rounded-2xl border border-brand-primary/12 bg-surface p-5 shadow-sm">
                    <span className="text-xs font-semibold uppercase tracking-wide text-text-main/60">
                      Hệ sinh thái
                    </span>
                    <p className="mt-3 text-3xl font-bold text-brand-primary">
                      {summary.ecosystems.total}
                    </p>
                    <p className="mt-1.5 text-xs text-text-main/75">
                      {summary.ecosystems.publicCount} hiển thị ·{' '}
                      {summary.ecosystems.scheduledCount} hẹn giờ ·{' '}
                      {summary.ecosystems.hiddenCount} ẩn
                    </p>
                  </div>
                ) : null}

                {summary.contacts ? (
                  <div className="rounded-2xl border border-brand-primary/12 bg-surface p-5 shadow-sm">
                    <span className="text-xs font-semibold uppercase tracking-wide text-text-main/60">
                      Liên hệ mới
                    </span>
                    <p className="mt-3 text-3xl font-bold text-brand-secondary">
                      {summary.contacts.newCount + summary.contacts.failedCount}
                    </p>
                    <p className="mt-1.5 text-xs text-text-main/75">
                      {summary.contacts.newCount} chờ xử lý · {summary.contacts.total} tổng
                    </p>
                  </div>
                ) : null}
              </section>
            )}

            {summary.scope === 'ADMIN' ? (
              <section
                aria-label="Hàng đợi chờ duyệt"
                className="rounded-2xl border border-brand-primary/12 bg-surface p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-primary/10 pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-brand-primary">
                      Hàng đợi nội dung chờ duyệt
                    </h2>
                    <p className="mt-0.5 text-xs text-text-main/70">
                      Các mục từ Bài viết, Hệ sinh thái, Banner, Tuyển dụng và Trang Giới thiệu cần Quản lý duyệt.
                    </p>
                  </div>
                  <Link
                    href="/posts"
                    className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/20 px-3.5 text-xs font-semibold text-brand-primary hover:bg-surface-soft"
                  >
                    <span>Mở quản lý bài viết</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {summary.pendingItems.length === 0 ? (
                  <p className="py-8 text-center text-sm text-text-main/70">
                    Hiện không có nội dung hay bản sửa nào đang chờ duyệt.
                  </p>
                ) : (
                  <div className="divide-y divide-brand-primary/10">
                    {summary.pendingItems.map((item) => {
                      const isPost = item.kind === 'POST' || item.kind === 'DRAFT';
                      const isLoadingRow = isPost && loadingPostId === item.postId;
                      const badge = PENDING_KIND_BADGE[item.kind];
                      return (
                        <div
                          key={`${item.kind}-${item.entityId}`}
                          className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                              >
                                {badge.label}
                              </span>
                              {item.brandNameVi ? (
                                <span className="text-xs text-text-main/65">
                                  {item.brandNameVi}
                                </span>
                              ) : null}
                              <span className="text-xs text-text-main/60">
                                · {item.authorName ?? 'Nhân sự CMS'}
                              </span>
                              {item.scheduledAt ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-brand-secondary">
                                  Đề xuất: {formatVnShortDateTime(item.scheduledAt)} VN
                                </span>
                              ) : null}
                            </div>
                            <p className="truncate text-sm font-semibold text-brand-primary">
                              {item.titleVi}
                            </p>
                            <p className="text-xs text-text-main/60">
                              Cập nhật: {formatVnShortDateTime(item.updatedAt)} VN
                              {item.reviewExpiresAt
                                ? ` · Hạn duyệt: ${formatVnShortDateTime(item.reviewExpiresAt)} VN`
                                : ''}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {isPost ? (
                              <button
                                type="button"
                                disabled={isLoadingRow}
                                onClick={() => void openPendingPost(item.postId, 'PREVIEW')}
                                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/20 px-3 text-xs font-semibold text-brand-primary hover:bg-surface-soft disabled:opacity-50"
                              >
                                {isLoadingRow ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                ) : (
                                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                <span>Xem nhanh</span>
                              </button>
                            ) : (
                              <Link
                                href={badge.href}
                                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/20 px-3 text-xs font-semibold text-brand-primary hover:bg-surface-soft"
                              >
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Mở trang</span>
                              </Link>
                            )}

                            <button
                              type="button"
                              disabled={isLoadingRow}
                              onClick={() => openGenericReview(item)}
                              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-brand-secondary px-3.5 text-xs font-semibold text-white hover:bg-brand-secondary/90 disabled:opacity-50"
                            >
                              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Duyệt ngay</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            ) : null}
          </>
        ) : null}

        <section aria-label="Lối tắt quản trị" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                href={action.href}
                className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-brand-primary/12 bg-surface p-5 transition-colors hover:border-brand-primary/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
              >
                <div>
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h2 className="mt-4 text-base font-semibold text-text-main group-hover:text-brand-primary">
                    {action.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-text-main/75">
                    {action.description}
                  </p>
                </div>

                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-brand-secondary">
                  <span>Mở mục này</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            );
          })}
        </section>
      </div>

      <PostQuickViewModal
        post={previewTarget}
        isAdmin={isAdmin}
        onClose={() => setPreviewTarget(null)}
        onPostUpdated={handlePostUpdated}
        onOpenReview={(target) => setReviewTarget(target)}
      />

      {isAdmin ? (
        <>
          <PostReviewDiffModal
            post={reviewTarget}
            onClose={() => setReviewTarget(null)}
            onPostUpdated={handlePostUpdated}
          />
          <ContentReviewModal
            target={contentReviewTarget}
            onClose={() => setContentReviewTarget(null)}
            onCompleted={() => {
              void refreshSummary();
            }}
          />
        </>
      ) : null}
    </>
  );
}
