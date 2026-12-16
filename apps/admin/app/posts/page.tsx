'use client';

import {
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { AuthUser, PostStatus, PostWithRelations, ReviewPostAction } from '@hungphu/shared';
import { AdminShell } from '@/components/AdminShell';
import { PageShellSkeleton, TableSkeleton } from '@/components/ui/Skeletons';
import { ApiError, apiFetch } from '@/lib/api-client';
import { usePageTitle } from '@/lib/use-page-title';
import {
  formatVnDateTime,
  fromVnDatetimeLocalToIso,
  isFutureDate,
  toVnDatetimeLocal,
} from '@/lib/vn-datetime';

type StatusFilter = 'ALL' | PostStatus;

function isScheduledInFuture(post: PostWithRelations): boolean {
  return post.status === 'PUBLISHED' && isFutureDate(post.scheduledAt);
}

function StatusBadge({ post }: { post: PostWithRelations }) {
  if (post.status === 'DRAFT') {
    return (
      <span className="inline-flex items-center rounded-full bg-surface-soft px-2.5 py-1 text-xs font-semibold text-text-main/75">
        Nháp
      </span>
    );
  }
  if (post.status === 'PENDING_REVIEW') {
    return (
      <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">
        Chờ duyệt
      </span>
    );
  }
  if (post.status === 'REJECTED') {
    return (
      <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-800">
        Bị từ chối
      </span>
    );
  }
  if (isScheduledInFuture(post)) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-brand-secondary">
        <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Đã lên lịch</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-brand-primary">
      Đã xuất bản
    </span>
  );
}

export default function AdminPostsPage() {
  usePageTitle('Bài viết');
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [posts, setPosts] = useState<PostWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Modal duyệt bài (ADMIN)
  const [reviewTarget, setReviewTarget] = useState<PostWithRelations | null>(null);
  const [reviewScheduleLocal, setReviewScheduleLocal] = useState('');
  const [reviewing, setReviewing] = useState(false);

  // Modal xóa bài
  const [deleteTarget, setDeleteTarget] = useState<PostWithRelations | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadData(): Promise<void> {
      try {
        const me = await apiFetch<{ user: AuthUser }>('/auth/me');
        if (!active) {
          return;
        }
        setUser(me.user);

        if (me.user.role !== 'ADMIN' && !me.user.permissions.includes('MANAGE_POSTS')) {
          setErrorMessage('Bạn không có quyền quản lý Bài viết.');
          return;
        }

        const list = await apiFetch<PostWithRelations[]>('/admin/posts');
        if (active) {
          setPosts(list);
        }
      } catch (error) {
        if (!active) {
          return;
        }
        if (error instanceof ApiError && error.status === 401) {
          router.replace('/login');
          return;
        }
        setErrorMessage(
          error instanceof ApiError ? error.message : 'Không thể tải danh sách bài viết.'
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadData();
    return () => {
      active = false;
    };
  }, [router]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (statusFilter !== 'ALL' && post.status !== statusFilter) {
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

  async function handleReviewAction(action: ReviewPostAction): Promise<void> {
    if (!reviewTarget) {
      return;
    }

    let scheduledAt: string | null = null;
    if (action === 'SCHEDULE') {
      const converted = fromVnDatetimeLocalToIso(reviewScheduleLocal);
      if (!converted) {
        toast.error('Vui lòng chọn ngày giờ đặt lịch theo giờ Việt Nam (UTC+7).');
        return;
      }
      if (new Date(converted).getTime() <= Date.now()) {
        toast.error('Thời gian đặt lịch phải ở trong tương lai.');
        return;
      }
      scheduledAt = converted;
    }

    setReviewing(true);
    try {
      const updated = await apiFetch<PostWithRelations>(`/admin/posts/${reviewTarget.id}/review`, {
        method: 'POST',
        body: JSON.stringify({ action, scheduledAt }),
      });
      setPosts((prev) => prev.map((entry) => (entry.id === updated.id ? updated : entry)));
      toast.success(
        action === 'PUBLISH_NOW'
          ? 'Đã duyệt và xuất bản bài viết.'
          : action === 'SCHEDULE'
            ? 'Đã duyệt và đặt lịch xuất bản bài viết.'
            : 'Đã trả bài viết về trạng thái Nháp.'
      );
      setReviewTarget(null);
      setReviewScheduleLocal('');
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không thể duyệt bài viết.');
    } finally {
      setReviewing(false);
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

  if (loading && !user) {
    return <PageShellSkeleton />;
  }

  if (!user) {
    return null;
  }

  const isAdmin = user.role === 'ADMIN';

  return (
    <AdminShell user={user}>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-brand-primary">Quản lý Bài viết</h1>
            <p className="mt-1 text-sm text-text-main/75">
              Soạn thảo tin tức song ngữ theo quy trình Nháp → Chờ duyệt → Xuất bản / Đặt lịch đăng.
            </p>
          </div>

          <Link
            href="/posts/new"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-primary/90"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Viết bài mới</span>
          </Link>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { value: 'ALL', label: 'Tất cả' },
                { value: 'DRAFT', label: 'Nháp' },
                { value: 'PENDING_REVIEW', label: 'Chờ duyệt' },
                { value: 'PUBLISHED', label: 'Đã xuất bản / Lên lịch' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`min-h-11 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                  statusFilter === tab.value
                    ? 'bg-brand-primary text-white'
                    : 'border border-brand-primary/15 bg-surface text-text-main hover:bg-surface-soft'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:max-w-xs">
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
          <div className="overflow-x-auto rounded-2xl border border-brand-primary/12 bg-surface shadow-sm">
            <table className="w-full min-w-[860px] border-collapse text-left text-sm">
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
                  const canDelete = isAdmin || post.authorId === user.id;
                  const canEdit = true;

                  return (
                    <tr key={post.id} className="transition-colors hover:bg-surface-soft/45">
                      <td className="px-4 py-3.5 align-middle">
                        <div className="flex items-center gap-3.5">
                          <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-lg border border-brand-primary/15 bg-surface-soft">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={post.thumbnailUrl || '/images/hung-phu-urban.webp'}
                              alt={post.titleVi}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 max-w-xs">
                            <p className="truncate font-semibold text-brand-primary">{post.titleVi}</p>
                            <p className="truncate text-xs text-text-main/70">{post.titleEn}</p>
                            <p className="mt-0.5 truncate font-mono text-[11px] text-text-main/55">
                              /{post.slug}
                            </p>
                          </div>
                        </div>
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
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge post={post} />
                          {post.draft ? (
                            <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900 ring-1 ring-amber-200">
                              Đang có thay đổi chờ duyệt
                            </span>
                          ) : null}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-middle text-xs text-text-main/80">
                        {formatVnDateTime(post.scheduledAt ?? post.publishedAt ?? post.updatedAt)}
                      </td>

                      <td className="px-4 py-3.5 text-right align-middle">
                        <div className="inline-flex items-center gap-2">
                          {isAdmin ? (
                            <button
                              type="button"
                              onClick={() => {
                                setReviewTarget(post);
                                setReviewScheduleLocal(toVnDatetimeLocal(post.scheduledAt));
                              }}
                              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-brand-secondary/10 px-3 text-xs font-semibold text-brand-secondary hover:bg-brand-secondary/20"
                            >
                              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Duyệt bài</span>
                            </button>
                          ) : null}

                          {canEdit ? (
                            <Link
                              href={`/posts/${post.id}`}
                              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-brand-primary/20 px-3 text-xs font-semibold text-brand-primary hover:bg-surface-soft"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Sửa</span>
                            </Link>
                          ) : null}

                          {canDelete ? (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(post)}
                              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50"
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
        )}
      </div>

      {/* Modal Duyệt bài (chỉ ADMIN) */}
      {reviewTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-brand-primary/15 bg-surface p-6 shadow-xl">
            <h2 className="text-lg font-bold text-brand-primary">Duyệt & Xuất bản bài viết</h2>
            <p className="mt-1 text-sm font-medium text-text-main">{reviewTarget.titleVi}</p>

            <div className="mt-4 rounded-xl border border-brand-primary/12 bg-surface-soft/70 p-4">
              <label
                htmlFor="review-schedule-input"
                className="mb-1.5 block text-xs font-semibold text-brand-primary"
              >
                Chọn thời điểm đặt lịch xuất bản (Giờ Việt Nam — UTC+7)
              </label>
              <input
                id="review-schedule-input"
                type="datetime-local"
                value={reviewScheduleLocal}
                onChange={(event) => setReviewScheduleLocal(event.target.value)}
                className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={reviewing}
                onClick={() => setReviewTarget(null)}
                className="inline-flex min-h-11 items-center rounded-xl border border-brand-primary/20 px-4 text-sm font-medium text-text-main hover:bg-surface-soft"
              >
                Đóng
              </button>

              <button
                type="button"
                disabled={reviewing}
                onClick={() => void handleReviewAction('RETURN_TO_DRAFT')}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 text-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Trả về nháp</span>
              </button>

              <button
                type="button"
                disabled={reviewing}
                onClick={() => void handleReviewAction('SCHEDULE')}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-brand-secondary px-4 text-sm font-semibold text-white hover:bg-brand-secondary/90 disabled:opacity-50"
              >
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
                <span>Đặt lịch đăng</span>
              </button>

              <button
                type="button"
                disabled={reviewing}
                onClick={() => void handleReviewAction('PUBLISH_NOW')}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white hover:bg-brand-primary/90 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Xuất bản ngay</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Modal Xóa bài */}
      {deleteTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-brand-primary/15 bg-surface p-6 shadow-xl">
            <h2 className="text-lg font-bold text-brand-primary">Xác nhận xóa bài viết</h2>
            <p className="mt-2 text-sm text-text-main/80">
              Bạn có chắc chắn muốn xóa bài viết <strong>{deleteTarget.titleVi}</strong>? Hành động này không thể hoàn tác.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="inline-flex min-h-11 items-center rounded-xl border border-brand-primary/20 px-4 text-sm font-medium text-text-main hover:bg-surface-soft"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex min-h-11 items-center rounded-xl bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
              >
                {deleting ? 'Đang xóa...' : 'Xóa bài viết'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
