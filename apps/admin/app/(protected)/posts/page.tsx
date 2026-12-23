'use client';

import {
  ArchiveRestore,
  ClipboardCheck,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { PostWithRelations } from '@hungphu/shared';
import { useAdminSession } from '@/components/AdminSessionProvider';
import { PostQuickViewModal } from '@/components/posts/PostQuickViewModal';
import { PostReviewDiffModal } from '@/components/posts/PostReviewDiffModal';
import { TableSkeleton } from '@/components/ui/Skeletons';
import { SubmitReviewModal, type SubmitReviewTarget } from '@/components/workflow/SubmitReviewModal';
import {
  WorkflowFilterTabs,
  WorkflowStatusBadge,
  type WorkflowTabKey,
  classifyWorkflowItem,
} from '@/components/workflow/workflow-ui';
import { ApiError, apiFetch } from '@/lib/api-client';
import { usePageTitle } from '@/lib/use-page-title';
import { formatVnDateTime } from '@/lib/vn-datetime';

const WEB_BASE_URL = (process.env.NEXT_PUBLIC_WEB_URL ?? 'http://localhost:3000').replace(
  /\/+$/,
  ''
);

export default function AdminPostsPage() {
  usePageTitle('Bài viết');
  const router = useRouter();
  const { user } = useAdminSession();
  const [posts, setPosts] = useState<PostWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<WorkflowTabKey>('ALL');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [previewTarget, setPreviewTarget] = useState<PostWithRelations | null>(null);
  const [reviewTarget, setReviewTarget] = useState<PostWithRelations | null>(null);
  const [submitTarget, setSubmitTarget] = useState<SubmitReviewTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PostWithRelations | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [unpublishingId, setUnpublishingId] = useState<string | null>(null);
  const [togglingVisibilityId, setTogglingVisibilityId] = useState<string | null>(null);

  const loadData = useCallback(async (): Promise<void> => {
    try {
      const list = await apiFetch<PostWithRelations[]>('/admin/posts');
      setPosts(list);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        router.replace('/login');
        return;
      }
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Không thể tải danh sách bài viết.'
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const list = await apiFetch<PostWithRelations[]>('/admin/posts');
        if (active) {
          setPosts(list);
        }
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          router.replace('/login');
          return;
        }
        if (active) {
          setErrorMessage(
            error instanceof ApiError ? error.message : 'Không thể tải danh sách bài viết.'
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
  }, [router]);

  const counts = useMemo<Record<WorkflowTabKey, number>>(() => {
    const result: Record<WorkflowTabKey, number> = {
      ALL: posts.length,
      VISIBLE: 0,
      SCHEDULED: 0,
      PENDING_REVIEW: 0,
      DRAFT: 0,
      REJECTED: 0,
      HIDDEN: 0,
      EXPIRED: 0,
    };
    for (const post of posts) {
      const cat = classifyWorkflowItem(post);
      result[cat] += 1;
      if (cat !== 'PENDING_REVIEW' && post.draft?.status === 'PENDING_REVIEW') {
        result.PENDING_REVIEW += 1;
      }
      if (cat !== 'REJECTED' && post.draft?.status === 'REJECTED') {
        result.REJECTED += 1;
      }
    }
    return result;
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      const cat = classifyWorkflowItem(post);
      if (statusFilter === 'PENDING_REVIEW') {
        if (cat !== 'PENDING_REVIEW' && post.draft?.status !== 'PENDING_REVIEW') {
          return false;
        }
      } else if (statusFilter === 'REJECTED') {
        if (cat !== 'REJECTED' && post.draft?.status !== 'REJECTED') {
          return false;
        }
      } else if (statusFilter !== 'ALL' && cat !== statusFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        post.titleVi.toLowerCase().includes(q) ||
        post.titleEn.toLowerCase().includes(q) ||
        post.slug.toLowerCase().includes(q)
      );
    });
  }, [posts, searchQuery, statusFilter]);

  function handlePostUpdated(updated: PostWithRelations): void {
    setPosts((prev) => prev.map((entry) => (entry.id === updated.id ? updated : entry)));
    setPreviewTarget((prev) => (prev?.id === updated.id ? updated : prev));
  }

  async function handleUnpublish(post: PostWithRelations): Promise<void> {
    setUnpublishingId(post.id);
    try {
      const updated = await apiFetch<PostWithRelations>(`/admin/posts/${post.id}/unpublish`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      handlePostUpdated(updated);
      toast.success(
        isAdmin
          ? `Đã đưa bài viết "${post.titleVi}" về Nháp.`
          : `Đã thu hồi "${post.titleVi}" về Nháp.`
      );
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không thể chuyển về Nháp.');
    } finally {
      setUnpublishingId(null);
    }
  }

  async function handleToggleVisibility(post: PostWithRelations): Promise<void> {
    setTogglingVisibilityId(post.id);
    try {
      const updated = await apiFetch<PostWithRelations>(`/admin/posts/${post.id}/visibility`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !post.isActive }),
      });
      handlePostUpdated(updated);
      toast.success(
        updated.isActive
          ? `Đã bật hiển thị "${updated.titleVi}".`
          : `Đã tạm ẩn "${updated.titleVi}".`
      );
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không thể đổi trạng thái hiển thị.');
    } finally {
      setTogglingVisibilityId(null);
    }
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!deleteTarget) {
      return;
    }
    setDeleting(true);
    try {
      await apiFetch<{ message: string }>(`/admin/posts/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      setPosts((prev) => prev.filter((entry) => entry.id !== deleteTarget.id));
      toast.success(`Đã xóa bài viết "${deleteTarget.titleVi}".`);
      setDeleteTarget(null);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không thể xóa bài viết.');
    } finally {
      setDeleting(false);
    }
  }

  const isAdmin = user.role === 'ADMIN';

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-brand-primary">Quản lý Bài viết</h1>
            <p className="mt-1 text-sm text-text-main/75">
              Bấm vào tiêu đề hoặc ảnh bìa để xem nhanh nội dung & lịch sử phiên bản.
            </p>
          </div>

          <Link
            href="/posts/new"
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-primary/90"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Viết bài mới</span>
          </Link>
        </div>

        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <WorkflowFilterTabs
            activeTab={statusFilter}
            onChange={setStatusFilter}
            counts={counts}
          />

          <div className="relative w-full xl:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-main/50"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Tìm tiêu đề hoặc slug..."
              className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface pl-10 pr-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
            />
          </div>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {errorMessage}
          </div>
        ) : loading ? (
          <TableSkeleton rows={5} columns={5} />
        ) : filteredPosts.length === 0 ? (
          <div className="rounded-2xl border border-brand-primary/12 bg-surface p-10 text-center">
            <FileText className="mx-auto h-8 w-8 text-brand-primary/40" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-text-main">Chưa có bài viết nào phù hợp.</p>
          </div>
        ) : (
          <>
            {/* Mobile Card View (< 768px) */}
            <div className="grid gap-3 md:hidden">
              {filteredPosts.map((post) => {
                const canDelete =
                  isAdmin ||
                  (post.authorId === user.id &&
                    (post.status === 'DRAFT' || post.status === 'REJECTED'));
                const canWithdraw =
                  !isAdmin &&
                  ((post.status === 'PENDING_REVIEW' &&
                    (!post.authorId || post.authorId === user.id)) ||
                    (post.draft?.status === 'PENDING_REVIEW' &&
                      (!post.draft.createdById || post.draft.createdById === user.id)));
                const brandText = post.brand
                  ? post.brand.deletedAt
                    ? `${post.brand.nameVi} (Đơn vị đã xóa)`
                    : post.brand.nameVi
                  : 'Tin chung Hưng Phú';

                return (
                  <article
                    key={post.id}
                    className="rounded-2xl border border-brand-primary/12 bg-surface p-4 shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => setPreviewTarget(post)}
                      className="flex w-full cursor-pointer items-start gap-3 text-left"
                    >
                      <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-lg border border-brand-primary/15 bg-surface-soft">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={post.thumbnailUrl || '/images/hung-phu-urban.webp'}
                          alt={post.titleVi}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-sm font-bold text-brand-primary">
                          {post.titleVi}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-text-main/55">
                          /{post.slug}
                        </p>
                      </div>
                    </button>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <WorkflowStatusBadge item={post} reviewExpiresAt={post.reviewExpiresAt} />
                      {post.draft ? (
                        <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 ring-1 ring-amber-200">
                          {post.draft.status === 'REJECTED'
                            ? 'Bản sửa bị từ chối'
                            : post.draft.status === 'DRAFT'
                              ? 'Đang có bản sửa nháp'
                              : 'Đang có thay đổi chờ duyệt'}
                        </span>
                      ) : null}
                      {post.status === 'DRAFT' && post.autoReturnedReason ? (
                        <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-950">
                          Tự trả về nháp (quá hạn)
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-3 space-y-1 text-xs text-text-main/75">
                      <p>
                        <strong>Hệ sinh thái:</strong> {brandText}
                      </p>
                      <p>
                        <strong>Tác giả:</strong> {post.author ? post.author.fullName : 'Tác giả đã nghỉ'}
                      </p>
                      <p>
                        <strong>Thời điểm:</strong>{' '}
                        {formatVnDateTime(post.scheduledAt ?? post.publishedAt ?? post.updatedAt)}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-brand-primary/10 pt-3">
                      <button
                        type="button"
                        onClick={() => setPreviewTarget(post)}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/20 px-3 text-xs font-semibold text-brand-primary hover:bg-surface-soft"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Xem nhanh</span>
                      </button>

                      {post.isPubliclyVisible === true ? (
                        <a
                          href={`${WEB_BASE_URL}/vi/tin-tuc/${post.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-secondary/25 px-3 text-xs font-semibold text-brand-secondary hover:bg-surface-soft"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Xem trên Web</span>
                        </a>
                      ) : null}

                      {isAdmin && (post.status === 'PENDING_REVIEW' || post.draft?.status === 'PENDING_REVIEW') ? (
                        <button
                          type="button"
                          onClick={() => setReviewTarget(post)}
                          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-brand-secondary/10 px-3 text-xs font-semibold text-brand-secondary hover:bg-brand-secondary/20"
                        >
                          <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Duyệt bài</span>
                        </button>
                      ) : null}

                      {post.status === 'DRAFT' || post.status === 'REJECTED' ? (
                        <button
                          type="button"
                          onClick={() =>
                            setSubmitTarget({
                              resourceType: 'POST',
                              id: post.id,
                              titleVi: post.titleVi,
                              proposedAt: post.scheduledAt,
                            })
                          }
                          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-amber-100 px-3 text-xs font-semibold text-amber-950 hover:bg-amber-200"
                        >
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Gửi duyệt</span>
                        </button>
                      ) : null}

                      {isAdmin && post.status === 'PUBLISHED' ? (
                        <>
                          <button
                            type="button"
                            disabled={togglingVisibilityId === post.id}
                            onClick={() => void handleToggleVisibility(post)}
                            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/20 px-3 text-xs font-semibold text-brand-primary hover:bg-surface-soft disabled:opacity-50"
                          >
                            {post.isActive ? (
                              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>{post.isActive ? 'Ẩn' : 'Hiện'}</span>
                          </button>

                          <button
                            type="button"
                            disabled={unpublishingId === post.id}
                            onClick={() => void handleUnpublish(post)}
                            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                          >
                            <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Gỡ về nháp</span>
                          </button>
                        </>
                      ) : canWithdraw ? (
                        <button
                          type="button"
                          disabled={unpublishingId === post.id}
                          onClick={() => void handleUnpublish(post)}
                          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                        >
                          <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Thu hồi</span>
                        </button>
                      ) : null}

                      <Link
                        href={`/posts/${post.id}`}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/20 px-3 text-xs font-semibold text-brand-primary hover:bg-surface-soft"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sửa</span>
                      </Link>

                      {canDelete ? (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(post)}
                          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Xóa</span>
                        </button>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Desktop Table (>= 768px) */}
            <div className="hidden overflow-x-auto rounded-2xl border border-brand-primary/12 bg-surface shadow-sm md:block">
              <table className="w-full min-w-[920px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-brand-primary/10 bg-surface-soft/75 text-xs font-semibold text-text-main/70">
                    <th className="px-4 py-3.5">Bài viết</th>
                    <th className="px-4 py-3.5">Hệ sinh thái & Tác giả</th>
                    <th className="px-4 py-3.5">Trạng thái</th>
                    <th className="px-4 py-3.5">Ngày đăng / Hẹn lịch</th>
                    <th className="px-4 py-3.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-primary/10">
                  {filteredPosts.map((post) => {
                    const canDelete =
                      isAdmin ||
                      (post.authorId === user.id &&
                        (post.status === 'DRAFT' || post.status === 'REJECTED'));
                    const canWithdraw =
                      !isAdmin &&
                      ((post.status === 'PENDING_REVIEW' &&
                        (!post.authorId || post.authorId === user.id)) ||
                        (post.draft?.status === 'PENDING_REVIEW' &&
                          (!post.draft.createdById || post.draft.createdById === user.id)));

                    return (
                      <tr key={post.id} className="transition-colors hover:bg-surface-soft/45">
                        <td className="px-4 py-3.5 align-middle">
                          <button
                            type="button"
                            onClick={() => setPreviewTarget(post)}
                            className="group flex w-full cursor-pointer items-center gap-3.5 text-left"
                          >
                            <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-lg border border-brand-primary/15 bg-surface-soft">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={post.thumbnailUrl || '/images/hung-phu-urban.webp'}
                                alt={post.titleVi}
                                className="h-full w-full object-cover transition-transform group-hover:scale-105"
                              />
                            </div>
                            <div className="min-w-0 max-w-xs">
                              <p className="truncate font-semibold text-brand-primary group-hover:underline">
                                {post.titleVi}
                              </p>
                              <p className="truncate text-xs text-text-main/70">{post.titleEn}</p>
                              <p className="mt-0.5 truncate font-mono text-[11px] text-text-main/55">
                                /{post.slug}
                              </p>
                            </div>
                          </button>
                        </td>

                        <td className="px-4 py-3.5 align-middle">
                          <p className="text-xs font-semibold text-text-main">
                            {post.brand
                              ? post.brand.deletedAt
                                ? `${post.brand.nameVi} (Đơn vị đã xóa)`
                                : post.brand.nameVi
                              : 'Tin chung Hưng Phú'}
                          </p>
                          <p className="mt-0.5 text-xs text-text-main/65">
                            {post.author ? post.author.fullName : 'Tác giả đã nghỉ'}
                          </p>
                        </td>

                        <td className="px-4 py-3.5 align-middle">
                          <div className="flex flex-col items-start gap-1.5">
                            <WorkflowStatusBadge
                              item={post}
                              reviewExpiresAt={post.reviewExpiresAt}
                            />
                            {post.draft ? (
                              <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900 ring-1 ring-amber-200">
                                {post.draft.status === 'REJECTED'
                                  ? 'Bản sửa bị từ chối'
                                  : post.draft.status === 'DRAFT'
                                    ? 'Đang có bản sửa nháp'
                                    : 'Đang có thay đổi chờ duyệt'}
                              </span>
                            ) : null}
                            {post.status === 'DRAFT' && post.autoReturnedReason ? (
                              <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-950">
                                Tự trả về nháp (quá hạn)
                              </span>
                            ) : null}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 align-middle text-xs text-text-main/80">
                          {formatVnDateTime(post.scheduledAt ?? post.publishedAt ?? post.updatedAt)}
                        </td>

                        <td className="px-4 py-3.5 text-right align-middle">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            {post.isPubliclyVisible === true ? (
                              <a
                                href={`${WEB_BASE_URL}/vi/tin-tuc/${post.slug}`}
                                target="_blank"
                                rel="noreferrer"
                                title="Xem trên Web"
                                className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-xl border border-brand-secondary/25 px-2.5 text-xs font-semibold text-brand-secondary hover:bg-surface-soft"
                              >
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Web</span>
                              </a>
                            ) : null}

                            {isAdmin && (post.status === 'PENDING_REVIEW' || post.draft?.status === 'PENDING_REVIEW') ? (
                              <button
                                type="button"
                                onClick={() => setReviewTarget(post)}
                                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-brand-secondary/10 px-3 text-xs font-semibold text-brand-secondary hover:bg-brand-secondary/20"
                              >
                                <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Duyệt bài</span>
                              </button>
                            ) : null}

                            {post.status === 'DRAFT' || post.status === 'REJECTED' ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setSubmitTarget({
                                    resourceType: 'POST',
                                    id: post.id,
                                    titleVi: post.titleVi,
                                    proposedAt: post.scheduledAt,
                                  })
                                }
                                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-amber-100 px-3 text-xs font-semibold text-amber-950 hover:bg-amber-200"
                              >
                                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Gửi duyệt</span>
                              </button>
                            ) : null}

                            {isAdmin && post.status === 'PUBLISHED' ? (
                              <>
                                <button
                                  type="button"
                                  disabled={togglingVisibilityId === post.id}
                                  onClick={() => void handleToggleVisibility(post)}
                                  className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/20 px-3 text-xs font-semibold text-brand-primary hover:bg-surface-soft disabled:opacity-50"
                                >
                                  {post.isActive ? (
                                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                                  ) : (
                                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                  )}
                                  <span>{post.isActive ? 'Ẩn' : 'Hiện'}</span>
                                </button>

                                <button
                                  type="button"
                                  disabled={unpublishingId === post.id}
                                  onClick={() => void handleUnpublish(post)}
                                  className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                                >
                                  <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Gỡ về nháp</span>
                                </button>
                              </>
                            ) : canWithdraw ? (
                              <button
                                type="button"
                                disabled={unpublishingId === post.id}
                                onClick={() => void handleUnpublish(post)}
                                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                              >
                                <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Thu hồi</span>
                              </button>
                            ) : null}

                            <Link
                              href={`/posts/${post.id}`}
                              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/20 px-3 text-xs font-semibold text-brand-primary hover:bg-surface-soft"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Sửa</span>
                            </Link>

                            {canDelete ? (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(post)}
                                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Xóa</span>
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <PostQuickViewModal
        post={previewTarget}
        isAdmin={isAdmin}
        onClose={() => setPreviewTarget(null)}
        onPostUpdated={handlePostUpdated}
        onOpenReview={(target) => setReviewTarget(target)}
      />

      {isAdmin ? (
        <PostReviewDiffModal
          post={reviewTarget}
          onClose={() => setReviewTarget(null)}
          onPostUpdated={handlePostUpdated}
        />
      ) : null}

      <SubmitReviewModal
        target={submitTarget}
        onClose={() => setSubmitTarget(null)}
        onSubmitted={() => {
          void loadData();
        }}
      />

      {deleteTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-brand-primary/15 bg-surface p-6 shadow-xl">
            <h2 className="text-lg font-bold text-brand-primary">Xác nhận xóa bài viết</h2>
            <p className="mt-2 text-sm text-text-main/80">
              Bạn có chắc chắn muốn xóa bài viết <strong>{deleteTarget.titleVi}</strong>? Bài viết
              sẽ được đưa vào lưu trữ và ẩn khỏi hệ thống.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-brand-primary/20 px-4 text-sm font-medium text-text-main hover:bg-surface-soft"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex min-h-11 cursor-pointer items-center rounded-xl bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
              >
                {deleting ? 'Đang xóa...' : 'Xóa bài viết'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
