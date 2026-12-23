'use client';

import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  GitCompareArrows,
  Loader2,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { BrandOption, PostWithRelations, ReviewPostAction } from '@hungphu/shared';
import { ApiError, apiFetch } from '@/lib/api-client';
import {
  formatVnDateTime,
  fromVnDatetimeLocalToIso,
  toVnDatetimeLocal,
} from '@/lib/vn-datetime';

interface PostReviewDiffModalProps {
  post: PostWithRelations | null;
  onClose: () => void;
  onPostUpdated: (post: PostWithRelations) => void;
}

const DIFF_FIELDS = [
  { key: 'titleVi', label: 'Tiêu đề (VI)' },
  { key: 'titleEn', label: 'Tiêu đề (EN)' },
  { key: 'excerptVi', label: 'Tóm tắt (VI)' },
  { key: 'excerptEn', label: 'Tóm tắt (EN)' },
  { key: 'contentVi', label: 'Nội dung (VI)' },
  { key: 'contentEn', label: 'Nội dung (EN)' },
  { key: 'thumbnailUrl', label: 'Ảnh bìa' },
  { key: 'brandId', label: 'Hệ sinh thái' },
] as const;

type DiffFieldKey = (typeof DIFF_FIELDS)[number]['key'];

function displayTextValue(val: string | null | undefined): string {
  if (!val || val.trim().length === 0) {
    return '(Trống)';
  }
  return val;
}

function PostReviewDiffContent({
  post,
  onClose,
  onPostUpdated,
}: Omit<PostReviewDiffModalProps, 'post'> & { post: PostWithRelations }) {
  const [target, setTarget] = useState<'POST' | 'DRAFT'>(() =>
    post.draft?.status === 'PENDING_REVIEW' ? 'DRAFT' : 'POST'
  );
  const [scheduleLocal, setScheduleLocal] = useState(() => toVnDatetimeLocal(post.scheduledAt));
  const [rejectionReason, setRejectionReason] = useState('');
  const [forceOverwriteStaleDraft, setForceOverwriteStaleDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [brandNamesById, setBrandNamesById] = useState<Record<string, string>>(() =>
    post.brand ? { [post.brand.id]: post.brand.nameVi } : {}
  );

  useEffect(() => {
    let active = true;
    async function loadBrands(): Promise<void> {
      try {
        const list = await apiFetch<BrandOption[]>('/admin/brands');
        if (!active) {
          return;
        }
        const map: Record<string, string> = {};
        for (const item of list) {
          map[item.id] = item.nameVi;
        }
        setBrandNamesById((prev) => ({ ...prev, ...map }));
      } catch {
        // Bỏ qua nếu không tải được danh sách brand phụ trợ; giữ fallback hiện có
      }
    }
    void loadBrands();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, submitting]);

  const diffItems = useMemo(() => {
    if (!post.draft) {
      return [];
    }
    function resolveBrandLabel(brandId: string | null | undefined): string {
      if (!brandId) {
        return 'Tin chung Hưng Phú';
      }
      return brandNamesById[brandId] ?? `Đơn vị (${brandId.slice(0, 8)}…)`;
    }

    return DIFF_FIELDS.filter(({ key }) => post[key] !== post.draft?.[key]).map(
      ({ key, label }) => {
        const rawBefore = post[key];
        const rawAfter = post.draft?.[key];
        const before =
          key === 'brandId'
            ? resolveBrandLabel(rawBefore)
            : displayTextValue(rawBefore);
        const after =
          key === 'brandId'
            ? resolveBrandLabel(rawAfter)
            : displayTextValue(rawAfter);

        return {
          key: key as DiffFieldKey,
          label,
          rawBefore: rawBefore ?? null,
          rawAfter: rawAfter ?? null,
          before,
          after,
        };
      }
    );
  }, [brandNamesById, post]);

  const activeDraft = post.draft ?? null;
  const hasPendingDraft = activeDraft?.status === 'PENDING_REVIEW';
  const hasPendingPost = post.status === 'PENDING_REVIEW';
  const isDraftMode = target === 'DRAFT' && activeDraft !== null;
  const isStaleDraft = Boolean(
    isDraftMode && activeDraft && activeDraft.baseVersion !== post.version
  );

  async function submitReview(action: ReviewPostAction): Promise<void> {
    if (action === 'APPROVE_DRAFT' && isStaleDraft && !forceOverwriteStaleDraft) {
      toast.error(
        'Bản sửa đang dựa trên phiên bản cũ. Vui lòng tích xác nhận ghi đè trước khi gộp.'
      );
      return;
    }

    let scheduledAt: string | null = null;
    if (action === 'SCHEDULE') {
      const converted = fromVnDatetimeLocalToIso(scheduleLocal);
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

    if (action === 'REJECT' && rejectionReason.trim().length < 3) {
      toast.error('Vui lòng nhập lý do từ chối (tối thiểu 3 ký tự).');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await apiFetch<PostWithRelations>(`/admin/posts/${post.id}/review`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          target: isDraftMode ? 'DRAFT' : 'POST',
          ...(action === 'SCHEDULE' ? { scheduledAt } : {}),
          ...(action === 'REJECT' ? { rejectionReason: rejectionReason.trim() } : {}),
          ...(action === 'APPROVE_DRAFT' && isStaleDraft
            ? { forceOverwriteStaleDraft: true }
            : {}),
        }),
      });
      onPostUpdated(updated);
      toast.success(
        action === 'PUBLISH_NOW'
          ? 'Đã duyệt và xuất bản bài viết.'
          : action === 'SCHEDULE'
            ? 'Đã duyệt và đặt lịch xuất bản bài viết.'
            : action === 'APPROVE_DRAFT'
              ? 'Đã gộp bản sửa song song vào bài viết.'
              : action === 'REJECT'
                ? 'Đã từ chối và gửi lý do lại cho tác giả.'
                : 'Đã trả về trạng thái Nháp.'
      );
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        toast.warning(error.message);
        onClose();
        window.location.reload();
        return;
      }
      toast.error(error instanceof ApiError ? error.message : 'Không thể duyệt bài viết.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-diff-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-brand-primary/15 bg-surface shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-brand-primary/10 px-6 py-4">
          <div className="min-w-0">
            <h2 id="review-diff-modal-title" className="text-lg font-bold text-brand-primary">
              {isDraftMode ? 'Duyệt bản sửa song song (Draft)' : 'Duyệt & Xuất bản bài viết'}
            </h2>
            <p className="mt-0.5 truncate text-sm font-medium text-text-main">{post.titleVi}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại duyệt bài"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-brand-primary/15 text-text-main/70 hover:bg-surface-soft"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {hasPendingDraft && hasPendingPost ? (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-brand-primary/12 bg-surface-soft/60 p-2">
              <button
                type="button"
                onClick={() => setTarget('DRAFT')}
                className={`min-h-11 cursor-pointer rounded-xl px-3.5 text-xs font-semibold ${
                  target === 'DRAFT' ? 'bg-brand-primary text-white' : 'text-text-main'
                }`}
              >
                Duyệt bản sửa song song
              </button>
              <button
                type="button"
                onClick={() => setTarget('POST')}
                className={`min-h-11 cursor-pointer rounded-xl px-3.5 text-xs font-semibold ${
                  target === 'POST' ? 'bg-brand-primary text-white' : 'text-text-main'
                }`}
              >
                Duyệt bài gốc
              </button>
            </div>
          ) : null}

          {isDraftMode && activeDraft ? (
            <div className="space-y-4">
              {post.status !== 'PUBLISHED' ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-xs text-brand-secondary">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p>
                    Bài gốc hiện chưa ở trạng thái <strong>Đã xuất bản</strong> ({post.status}).
                    Gộp bản sửa chỉ cập nhật nội dung bài gốc và <strong>không</strong> tự động đẩy
                    lên trang công khai.
                  </p>
                </div>
              ) : null}

              {isStaleDraft ? (
                <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <p>
                      Cảnh báo xung đột phiên bản: bản sửa được tạo từ{' '}
                      <strong>v{activeDraft.baseVersion}</strong>, nhưng bài gốc đã cập nhật lên{' '}
                      <strong>v{post.version}</strong>.
                    </p>
                  </div>
                  <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={forceOverwriteStaleDraft}
                      onChange={(event) => setForceOverwriteStaleDraft(event.target.checked)}
                      className="h-4 w-4 accent-brand-primary"
                    />
                    <span>Tôi đã kiểm tra diff và xác nhận ghi đè bài gốc hiện tại</span>
                  </label>
                </div>
              ) : null}

              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-brand-primary">
                  <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
                  <span>Các trường thay đổi ({diffItems.length})</span>
                </div>

                {diffItems.length === 0 ? (
                  <p className="rounded-xl border border-brand-primary/10 bg-surface-soft/50 p-3 text-xs text-text-main/75">
                    Nội dung bản sửa hiện trùng khớp với bài gốc.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {diffItems.map((diff) => (
                      <div
                        key={diff.key}
                        className="rounded-xl border border-brand-primary/12 bg-surface-soft/45 p-3 text-xs"
                      >
                        <p className="font-semibold text-brand-primary">{diff.label}</p>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          <div className="rounded-lg border border-red-200/80 bg-red-50/60 p-2.5">
                            <p className="mb-1 text-[11px] font-semibold text-red-800">
                              Bản đang có
                            </p>
                            {diff.key === 'thumbnailUrl' ? (
                              diff.rawBefore ? (
                                <div className="space-y-1.5">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={diff.rawBefore}
                                    alt="Ảnh bìa hiện tại"
                                    className="h-24 w-40 rounded-md border border-red-200 object-cover"
                                  />
                                  <a
                                    href={diff.rawBefore}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="block break-all text-[11px] text-brand-secondary underline"
                                  >
                                    {diff.rawBefore}
                                  </a>
                                </div>
                              ) : (
                                <p className="text-text-main/70">(Không có ảnh)</p>
                              )
                            ) : (
                              <div className="max-h-56 overflow-y-auto whitespace-pre-wrap break-words text-text-main/85">
                                {diff.before}
                              </div>
                            )}
                          </div>
                          <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/60 p-2.5">
                            <p className="mb-1 text-[11px] font-semibold text-brand-primary">
                              Đề xuất mới
                            </p>
                            {diff.key === 'thumbnailUrl' ? (
                              diff.rawAfter ? (
                                <div className="space-y-1.5">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={diff.rawAfter}
                                    alt="Ảnh bìa đề xuất mới"
                                    className="h-24 w-40 rounded-md border border-emerald-200 object-cover"
                                  />
                                  <a
                                    href={diff.rawAfter}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="block break-all text-[11px] text-brand-secondary underline"
                                  >
                                    {diff.rawAfter}
                                  </a>
                                </div>
                              ) : (
                                <p className="text-text-main/70">(Xóa ảnh bìa)</p>
                              )
                            ) : (
                              <div className="max-h-56 overflow-y-auto whitespace-pre-wrap break-words text-text-main">
                                {diff.after}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {(post.scheduledAt || post.reviewExpiresAt) && post.status === 'PENDING_REVIEW' ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/75 p-3.5 text-xs text-amber-950">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    {post.scheduledAt ? (
                      <p>
                        <strong>Nhân viên đề xuất xuất bản lúc:</strong>{' '}
                        {formatVnDateTime(post.scheduledAt)} (UTC+7)
                      </p>
                    ) : null}
                    {post.reviewExpiresAt ? (
                      <p>
                        <strong>Hạn chót duyệt:</strong> {formatVnDateTime(post.reviewExpiresAt)}{' '}
                        (quá hạn sẽ tự trả về Nháp)
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : null}

              <div className="rounded-xl border border-brand-primary/12 bg-surface-soft/70 p-4">
                <label
                  htmlFor="review-schedule-input"
                  className="mb-1.5 block text-xs font-semibold text-brand-primary"
                >
                  Đặt lịch xuất bản (Giờ Việt Nam — UTC+7, nếu chọn &ldquo;Đặt lịch đăng&rdquo;)
                </label>
                <input
                  id="review-schedule-input"
                  type="datetime-local"
                  value={scheduleLocal}
                  onChange={(event) => setScheduleLocal(event.target.value)}
                  className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="rounded-xl border border-red-200/70 bg-red-50/40 p-4">
            <label
              htmlFor="review-rejection-reason"
              className="mb-1.5 block text-xs font-semibold text-red-900"
            >
              Lý do từ chối (bắt buộc tối thiểu 3 ký tự nếu bấm &ldquo;Từ chối&rdquo;)
            </label>
            <textarea
              id="review-rejection-reason"
              rows={2}
              value={rejectionReason}
              onChange={(event) => setRejectionReason(event.target.value)}
              placeholder="Ví dụ: Vui lòng bổ sung mô tả tiếng Anh và kiểm tra lại ảnh bìa..."
              className="w-full rounded-xl border border-red-200 bg-surface px-3.5 py-2.5 text-sm text-text-main focus:border-red-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-brand-primary/10 bg-surface px-6 py-4">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-brand-primary/20 px-4 text-sm font-medium text-text-main hover:bg-surface-soft"
          >
            Đóng
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => void submitReview('RETURN_TO_DRAFT')}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 text-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Trả về nháp</span>
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => void submitReview('REJECT')}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-red-700 px-3.5 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
          >
            <XCircle className="h-4 w-4" aria-hidden="true" />
            <span>Từ chối</span>
          </button>

          {isDraftMode ? (
            <button
              type="button"
              disabled={submitting || (isStaleDraft && !forceOverwriteStaleDraft)}
              onClick={() => void submitReview('APPROVE_DRAFT')}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white hover:bg-brand-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Gộp bản sửa</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitReview('SCHEDULE')}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-brand-secondary px-4 text-sm font-semibold text-white hover:bg-brand-secondary/90 disabled:opacity-50"
              >
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
                <span>Đặt lịch đăng</span>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitReview('PUBLISH_NOW')}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white hover:bg-brand-primary/90 disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Xuất bản ngay</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function PostReviewDiffModal(props: PostReviewDiffModalProps) {
  if (!props.post) {
    return null;
  }
  return <PostReviewDiffContent key={props.post.id} {...props} post={props.post} />;
}
