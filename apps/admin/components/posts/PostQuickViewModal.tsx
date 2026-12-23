'use client';

import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  History,
  Loader2,
  Pencil,
  RotateCcw,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { PostRevisionInfo, PostWithRelations } from '@hungphu/shared';
import { ApiError, apiFetch } from '@/lib/api-client';
import { formatVnDateTime, isFutureDate } from '@/lib/vn-datetime';

const WEB_BASE_URL = (process.env.NEXT_PUBLIC_WEB_URL ?? 'http://localhost:3000').replace(
  /\/+$/,
  ''
);

const ACTION_LABELS: Record<string, string> = {
  CREATE: 'Tạo bài viết',
  UPDATE: 'Cập nhật nội dung',
  SAVE_DRAFT: 'Lưu bản sửa nháp',
  SUBMIT_REVIEW: 'Gửi chờ duyệt',
  SUBMIT_DRAFT: 'Gửi duyệt bản sửa',
  PUBLISH_NOW: 'Xuất bản ngay',
  APPROVE_PUBLISH: 'Duyệt xuất bản ngay',
  SCHEDULE: 'Đặt lịch đăng',
  APPROVE_SCHEDULE: 'Duyệt và đặt lịch đăng',
  APPROVE_DRAFT: 'Gộp bản sửa',
  REJECT: 'Từ chối',
  REJECT_DRAFT: 'Từ chối bản sửa',
  RETURN_TO_DRAFT: 'Trả về nháp',
  AUTO_EXPIRE_TO_DRAFT: 'Hệ thống tự trả về nháp (quá hạn)',
  UNPUBLISH: 'Gỡ bài / Thu hồi',
  HIDE: 'Tạm ẩn trên web',
  SHOW: 'Hiển thị lại trên web',
  RESTORE: 'Khôi phục phiên bản',
  SOFT_DELETE: 'Xóa mềm',
};

const FIELD_LABELS: Record<string, string> = {
  titleVi: 'Tiêu đề VI',
  titleEn: 'Tiêu đề EN',
  excerptVi: 'Tóm tắt VI',
  excerptEn: 'Tóm tắt EN',
  contentVi: 'Nội dung VI',
  contentEn: 'Nội dung EN',
  thumbnailUrl: 'Ảnh bìa',
  brandId: 'Hệ sinh thái',
};

interface PostQuickViewModalProps {
  post: PostWithRelations | null;
  isAdmin: boolean;
  onClose: () => void;
  onPostUpdated: (post: PostWithRelations) => void;
  onOpenReview?: (post: PostWithRelations) => void;
}

function QuickStatusBadge({ post }: { post: PostWithRelations }) {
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
  if (isFutureDate(post.scheduledAt)) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-brand-secondary">
        <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Đã lên lịch</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-brand-primary">
      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
      <span>Đã xuất bản</span>
    </span>
  );
}

function PostQuickViewContent({
  post,
  isAdmin,
  onClose,
  onPostUpdated,
  onOpenReview,
}: Omit<PostQuickViewModalProps, 'post'> & { post: PostWithRelations }) {
  const [tab, setTab] = useState<'CONTENT' | 'HISTORY'>('CONTENT');
  const [lang, setLang] = useState<'VI' | 'EN'>('VI');
  const [revisions, setRevisions] = useState<PostRevisionInfo[]>([]);
  const [loadingRevisions, setLoadingRevisions] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  async function loadRevisions(): Promise<void> {
    setLoadingRevisions(true);
    try {
      const list = await apiFetch<PostRevisionInfo[]>(`/admin/posts/${post.id}/revisions`);
      setRevisions(list);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không thể tải lịch sử chỉnh sửa.');
    } finally {
      setLoadingRevisions(false);
    }
  }

  function handleSelectHistoryTab(): void {
    setTab('HISTORY');
    if (revisions.length === 0 && !loadingRevisions) {
      void loadRevisions();
    }
  }

  async function handleRestore(revisionId: string): Promise<void> {
    setRestoringId(revisionId);
    try {
      const updated = await apiFetch<PostWithRelations>(
        `/admin/posts/${post.id}/revisions/${revisionId}/restore`,
        {
          method: 'POST',
          body: JSON.stringify({}),
        }
      );
      onPostUpdated(updated);
      setConfirmRestoreId(null);
      toast.success('Đã khôi phục phiên bản bài viết.');
      await loadRevisions();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không thể khôi phục phiên bản.');
    } finally {
      setRestoringId(null);
    }
  }

  const hasPendingDraft = post.draft?.status === 'PENDING_REVIEW';
  const showReviewButton =
    isAdmin && Boolean(onOpenReview) && (post.status === 'PENDING_REVIEW' || hasPendingDraft);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-post-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-brand-primary/15 bg-surface shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-brand-primary/10 px-6 py-4">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <QuickStatusBadge post={post} />
              <span className="rounded-full bg-surface-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-brand-secondary">
                v{post.version}
              </span>
              {post.draft ? (
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900 ring-1 ring-amber-200">
                  {post.draft.status === 'REJECTED'
                    ? 'Bản sửa bị từ chối'
                    : post.draft.status === 'DRAFT'
                      ? 'Đang có bản sửa nháp'
                      : 'Đang có thay đổi chờ duyệt'}
                </span>
              ) : null}
            </div>
            <h2 id="quick-view-post-title" className="truncate text-lg font-bold text-brand-primary">
              {post.titleVi}
            </h2>
            <p className="truncate font-mono text-xs text-text-main/60">/{post.slug}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại xem nhanh"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-brand-primary/15 text-text-main/70 transition-colors hover:bg-surface-soft hover:text-brand-primary"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2 border-b border-brand-primary/10 bg-surface-soft/50 px-6 py-2">
          <button
            type="button"
            onClick={() => setTab('CONTENT')}
            className={`min-h-11 cursor-pointer rounded-xl px-4 text-xs font-semibold transition-colors ${
              tab === 'CONTENT' ? 'bg-brand-primary text-white' : 'text-text-main/80 hover:bg-surface'
            }`}
          >
            Nội dung bài viết
          </button>
          <button
            type="button"
            onClick={handleSelectHistoryTab}
            className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-colors ${
              tab === 'HISTORY' ? 'bg-brand-primary text-white' : 'text-text-main/80 hover:bg-surface'
            }`}
          >
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Lịch sử chỉnh sửa</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {tab === 'CONTENT' ? (
            <div className="space-y-5">
              {post.status === 'REJECTED' && post.rejectionReason ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Lý do từ chối bài viết:</p>
                    <p className="mt-0.5">{post.rejectionReason}</p>
                  </div>
                </div>
              ) : null}

              {post.draft?.status === 'REJECTED' && post.draft.rejectionReason ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Lý do từ chối bản sửa song song:</p>
                    <p className="mt-0.5">{post.draft.rejectionReason}</p>
                  </div>
                </div>
              ) : null}

              <div className="grid gap-3 rounded-xl border border-brand-primary/10 bg-surface-soft/55 p-4 text-xs sm:grid-cols-3">
                <div>
                  <p className="text-text-main/60">Hệ sinh thái</p>
                  <p className="mt-0.5 font-semibold text-text-main">
                    {post.brand
                      ? post.brand.deletedAt
                        ? `${post.brand.nameVi} (Đơn vị đã xóa)`
                        : post.brand.nameVi
                      : 'Tin chung Hưng Phú'}
                  </p>
                </div>
                <div>
                  <p className="text-text-main/60">Tác giả</p>
                  <p className="mt-0.5 font-semibold text-text-main">
                    {post.author ? post.author.fullName : 'Tác giả đã nghỉ'}
                  </p>
                </div>
                <div>
                  <p className="text-text-main/60">Thời điểm hiển thị / cập nhật</p>
                  <p className="mt-0.5 font-semibold text-text-main">
                    {formatVnDateTime(post.scheduledAt ?? post.publishedAt ?? post.updatedAt)}
                  </p>
                </div>
              </div>

              {post.thumbnailUrl ? (
                <div className="overflow-hidden rounded-xl border border-brand-primary/12 bg-surface-soft">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={post.thumbnailUrl}
                    alt={post.titleVi}
                    className="aspect-video w-full object-cover"
                  />
                </div>
              ) : null}

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-text-main/60">
                  Xem trước nội dung
                </span>
                <div className="inline-flex rounded-xl border border-brand-primary/15 bg-surface-soft p-1">
                  <button
                    type="button"
                    onClick={() => setLang('VI')}
                    className={`min-h-9 cursor-pointer rounded-lg px-3 text-xs font-semibold transition-colors ${
                      lang === 'VI' ? 'bg-brand-primary text-white' : 'text-text-main'
                    }`}
                  >
                    Tiếng Việt
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('EN')}
                    className={`min-h-9 cursor-pointer rounded-lg px-3 text-xs font-semibold transition-colors ${
                      lang === 'EN' ? 'bg-brand-primary text-white' : 'text-text-main'
                    }`}
                  >
                    Tiếng Anh
                  </button>
                </div>
              </div>

              <article className="space-y-3 rounded-xl border border-brand-primary/12 bg-surface p-4">
                <h3 className="text-base font-bold text-brand-primary">
                  {lang === 'VI' ? post.titleVi : post.titleEn}
                </h3>
                {(lang === 'VI' ? post.excerptVi : post.excerptEn) ? (
                  <p className="text-sm font-medium text-text-main/80">
                    {lang === 'VI' ? post.excerptVi : post.excerptEn}
                  </p>
                ) : null}
                <div className="whitespace-pre-line border-t border-brand-primary/10 pt-3 text-sm leading-relaxed text-text-main">
                  {lang === 'VI' ? post.contentVi : post.contentEn}
                </div>
              </article>
            </div>
          ) : loadingRevisions ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-text-main/70">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Đang tải lịch sử phiên bản...</span>
            </div>
          ) : revisions.length === 0 ? (
            <p className="py-8 text-center text-sm text-text-main/70">
              Chưa có lịch sử chỉnh sửa nào được ghi nhận.
            </p>
          ) : (
            <ol className="space-y-3">
              {revisions.map((rev) => (
                <li
                  key={rev.id}
                  className="rounded-xl border border-brand-primary/12 bg-surface-soft/45 p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-brand-primary px-2 py-0.5 font-mono font-semibold text-white">
                        v{rev.version}
                      </span>
                      <span className="font-semibold text-brand-primary">
                        {ACTION_LABELS[rev.action] ?? rev.action}
                      </span>
                      <span className="text-text-main/70">
                        · {rev.actor ? rev.actor.fullName : 'Hệ thống'}
                      </span>
                    </div>
                    <span className="text-text-main/60">{formatVnDateTime(rev.createdAt)}</span>
                  </div>

                  {rev.changedFields.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {rev.changedFields.map((field) => (
                        <span
                          key={field}
                          className="rounded-md bg-surface px-2 py-0.5 text-[11px] font-medium text-text-main/80 ring-1 ring-brand-primary/10"
                        >
                          {FIELD_LABELS[field] ?? field}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  {rev.note ? (
                    <p className="mt-2 rounded-lg bg-surface p-2 text-text-main/80">
                      Ghi chú: {rev.note}
                    </p>
                  ) : null}

                  {isAdmin && rev.action !== 'SOFT_DELETE' ? (
                    <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                      {confirmRestoreId === rev.id ? (
                        <>
                          <span className="text-[11px] font-medium text-amber-900">
                            Khôi phục nội dung về bản v{rev.version}?
                          </span>
                          <button
                            type="button"
                            disabled={restoringId === rev.id}
                            onClick={() => setConfirmRestoreId(null)}
                            className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-brand-primary/20 px-3 text-xs font-medium text-text-main hover:bg-surface"
                          >
                            Hủy
                          </button>
                          <button
                            type="button"
                            disabled={restoringId === rev.id}
                            onClick={() => void handleRestore(rev.id)}
                            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-brand-primary px-3 text-xs font-semibold text-white hover:bg-brand-primary/90 disabled:opacity-50"
                          >
                            {restoringId === rev.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>Xác nhận khôi phục</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmRestoreId(rev.id)}
                          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/20 bg-surface px-3 text-xs font-semibold text-brand-primary hover:bg-surface-soft"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Khôi phục phiên bản này</span>
                        </button>
                      )}
                    </div>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-brand-primary/10 bg-surface px-6 py-4">
          {post.isPubliclyVisible === true ? (
            <a
              href={`${WEB_BASE_URL}/vi/tin-tuc/${post.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-secondary/30 bg-surface px-4 text-sm font-semibold text-brand-secondary hover:bg-surface-soft"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>Xem trên Web</span>
            </a>
          ) : null}

          {showReviewButton && onOpenReview ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenReview(post);
              }}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-brand-secondary px-4 text-sm font-semibold text-white hover:bg-brand-secondary/90"
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              <span>Duyệt bài</span>
            </button>
          ) : null}

          <Link
            href={`/posts/${post.id}`}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white hover:bg-brand-primary/90"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            <span>Mở trang sửa</span>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-brand-primary/20 px-4 text-sm font-medium text-text-main hover:bg-surface-soft"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

export function PostQuickViewModal(props: PostQuickViewModalProps) {
  if (!props.post) {
    return null;
  }
  return <PostQuickViewContent key={props.post.id} {...props} post={props.post} />;
}
