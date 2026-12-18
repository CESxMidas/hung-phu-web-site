'use client';

import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Clock3,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { Banner } from '@hungphu/shared';
import { TableSkeleton } from '@/components/ui/Skeletons';
import { ApiError, apiFetch } from '@/lib/api-client';
import { usePageTitle } from '@/lib/use-page-title';
import { formatVnDateTime, formatVnShortDateTime } from '@/lib/vn-datetime';

type BannerComputedStatus = 'VISIBLE' | 'SCHEDULED' | 'EXPIRED' | 'HIDDEN';
type StatusFilter = 'ALL' | BannerComputedStatus;

function getBannerStatus(item: Banner): BannerComputedStatus {
  if (!item.isActive) {
    return 'HIDDEN';
  }
  const now = Date.now();
  if (item.startAt) {
    const startMs = new Date(item.startAt).getTime();
    if (!Number.isNaN(startMs) && startMs > now) {
      return 'SCHEDULED';
    }
  }
  if (item.endAt) {
    const endMs = new Date(item.endAt).getTime();
    if (!Number.isNaN(endMs) && endMs <= now) {
      return 'EXPIRED';
    }
  }
  return 'VISIBLE';
}

function StatusBadge({ item }: { item: Banner }) {
  const status = getBannerStatus(item);
  if (status === 'VISIBLE') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-brand-primary/10 px-2.5 py-1 text-xs font-semibold text-brand-primary">
        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
        Đang hiển thị
      </span>
    );
  }
  if (status === 'SCHEDULED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">
        <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
        Hẹn lịch ({formatVnShortDateTime(item.startAt)})
      </span>
    );
  }
  if (status === 'EXPIRED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-800">
        <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
        Đã hết hạn
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-text-main/10 px-2.5 py-1 text-xs font-semibold text-text-main/75">
      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
      Đang ẩn
    </span>
  );
}

function ModeBadge({ displayMode }: { displayMode: Banner['displayMode'] }) {
  if (displayMode === 'IMAGE_ONLY') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-brand-accent/50 bg-brand-accent/15 px-2 py-0.5 text-[11px] font-semibold text-brand-primary">
        Poster có sẵn chữ
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-brand-secondary/25 bg-brand-secondary/10 px-2 py-0.5 text-[11px] font-semibold text-brand-secondary">
      Ảnh + Chữ CMS
    </span>
  );
}

export default function BannersPage() {
  usePageTitle('Quản lý Banner');
  const router = useRouter();
  const [items, setItems] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [previewTarget, setPreviewTarget] = useState<Banner | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Banner | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadData(): Promise<void> {
      try {
        const data = await apiFetch<Banner[]>('/admin/banners');
        if (active) {
          setItems(data);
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
          error instanceof ApiError ? error.message : 'Không thể tải danh sách Banner.'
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

  useEffect(() => {
    if (!previewTarget && !deleteTarget) {
      return;
    }
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        if (!deleting) {
          setDeleteTarget(null);
        }
        setPreviewTarget(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deleteTarget, deleting, previewTarget]);

  const counts = useMemo(() => {
    return {
      ALL: items.length,
      VISIBLE: items.filter((b) => getBannerStatus(b) === 'VISIBLE').length,
      SCHEDULED: items.filter((b) => getBannerStatus(b) === 'SCHEDULED').length,
      EXPIRED: items.filter((b) => getBannerStatus(b) === 'EXPIRED').length,
      HIDDEN: items.filter((b) => getBannerStatus(b) === 'HIDDEN').length,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'ALL' && getBannerStatus(item) !== statusFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        item.titleVi.toLowerCase().includes(q) ||
        item.titleEn.toLowerCase().includes(q) ||
        (item.badgeVi ?? '').toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, statusFilter]);

  async function handleQuickToggle(item: Banner): Promise<void> {
    setBusyId(item.id);
    try {
      const updated = await apiFetch<Banner>(`/admin/banners/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      setItems((prev) => prev.map((entry) => (entry.id === updated.id ? updated : entry)));
      toast.success(
        updated.isActive
          ? `Đã bật hiển thị "${updated.titleVi}".`
          : `Đã ẩn Banner "${updated.titleVi}".`
      );
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không thể đổi trạng thái Banner.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleMoveOrder(index: number, direction: -1 | 1): Promise<void> {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length || reordering) {
      return;
    }

    const nextItems = [...items];
    const [moved] = nextItems.splice(index, 1);
    if (!moved) {
      return;
    }
    nextItems.splice(targetIndex, 0, moved);

    const payload = {
      items: nextItems.map((entry, idx) => ({
        id: entry.id,
        sortOrder: idx + 1,
      })),
    };

    const previous = items;
    setItems(nextItems.map((entry, idx) => ({ ...entry, sortOrder: idx + 1 })));
    setReordering(true);

    try {
      const saved = await apiFetch<Banner[]>('/admin/banners/reorder', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setItems(saved);
      toast.success('Đã cập nhật thứ tự Banner Trang chủ.');
    } catch (error) {
      setItems(previous);
      toast.error(error instanceof ApiError ? error.message : 'Không thể sắp xếp thứ tự.');
    } finally {
      setReordering(false);
    }
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!deleteTarget) {
      return;
    }
    setDeleting(true);
    try {
      await apiFetch<{ message: string }>(`/admin/banners/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      setItems((prev) => prev.filter((entry) => entry.id !== deleteTarget.id));
      toast.success(`Đã chuyển Banner "${deleteTarget.titleVi}" vào thùng rác.`);
      setDeleteTarget(null);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không thể xóa Banner.');
    } finally {
      setDeleting(false);
    }
  }

  const tabs: Array<{ value: StatusFilter; label: string }> = [
    { value: 'ALL', label: `Tất cả (${counts.ALL})` },
    { value: 'VISIBLE', label: `Đang hiển thị (${counts.VISIBLE})` },
    { value: 'SCHEDULED', label: `Hẹn lịch (${counts.SCHEDULED})` },
    { value: 'EXPIRED', label: `Đã hết hạn (${counts.EXPIRED})` },
    { value: 'HIDDEN', label: `Đang ẩn (${counts.HIDDEN})` },
  ];

  const canReorder = statusFilter === 'ALL' && searchQuery.trim() === '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">Banner Trang chủ</h1>
          <p className="mt-1 text-sm text-text-main/75">
            Quản lý slider đầu Trang chủ: banner chữ đè song ngữ hoặc ảnh thiết kế sẵn kèm hẹn giờ.
          </p>
        </div>

        <Link
          href="/banners/new"
          className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Thêm Banner mới</span>
        </Link>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-brand-primary/12 bg-surface p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Lọc trạng thái Banner">
          {tabs.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.value)}
                className={`min-h-11 cursor-pointer rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-brand-primary text-white shadow-sm'
                    : 'bg-surface-soft text-text-main/80 hover:bg-brand-primary/10 hover:text-brand-primary'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-main/50"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Tìm theo tiêu đề banner..."
            aria-label="Tìm theo tiêu đề banner"
            className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface pl-10 pr-3 text-sm text-text-main placeholder:text-text-main/45 focus:border-brand-primary focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={5} columns={6} />
      ) : errorMessage ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {errorMessage}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-brand-primary/12 bg-surface p-10 text-center shadow-sm">
          <ImageIcon
            className="mx-auto h-10 w-10 text-brand-primary/40"
            aria-hidden="true"
          />
          <p className="mt-3 text-base font-semibold text-brand-primary">
            {items.length === 0
              ? 'Chưa có Banner nào trong hệ thống'
              : 'Không tìm thấy Banner phù hợp'}
          </p>
          <p className="mt-1 text-sm text-text-main/70">
            {items.length === 0
              ? 'Khi chưa có banner nào hiển thị, Trang chủ sẽ tự dùng Hero Khu đô thị Hưng Phú mặc định.'
              : 'Thử xóa từ khóa tìm kiếm hoặc chọn tab "Tất cả".'}
          </p>
          {items.length === 0 ? (
            <Link
              href="/banners/new"
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white hover:bg-brand-primary/90"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Tạo Banner đầu tiên</span>
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-brand-primary/12 bg-surface shadow-sm">
          <table className="w-full min-w-[920px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-brand-primary/10 bg-surface-soft/75 text-xs font-semibold uppercase tracking-wide text-text-main/70">
                <th className="px-4 py-3.5">Thứ tự</th>
                <th className="px-4 py-3.5">Ảnh</th>
                <th className="px-4 py-3.5">Tiêu đề &amp; Chế độ</th>
                <th className="px-4 py-3.5">Trạng thái</th>
                <th className="px-4 py-3.5">Lịch hiển thị (UTC+7)</th>
                <th className="px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-primary/10">
              {filteredItems.map((item, idx) => {
                const isBusy = busyId === item.id;
                return (
                  <motion.tr
                    key={item.id}
                    layout
                    className="transition-colors hover:bg-surface-soft/40"
                  >
                    <td className="px-4 py-3 align-middle">
                      <div className="flex items-center gap-1">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-surface-soft text-xs font-bold text-brand-primary">
                          #{item.sortOrder}
                        </span>
                        {canReorder ? (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleMoveOrder(idx, -1)}
                              disabled={idx === 0 || reordering}
                              aria-label={`Đưa "${item.titleVi}" lên`}
                              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-text-main/70 hover:bg-brand-primary/10 hover:text-brand-primary disabled:cursor-not-allowed disabled:opacity-35"
                            >
                              <ArrowUp className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleMoveOrder(idx, 1)}
                              disabled={idx === filteredItems.length - 1 || reordering}
                              aria-label={`Đưa "${item.titleVi}" xuống`}
                              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-text-main/70 hover:bg-brand-primary/10 hover:text-brand-primary disabled:cursor-not-allowed disabled:opacity-35"
                            >
                              <ArrowDown className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </>
                        ) : null}
                      </div>
                    </td>

                    <td className="px-4 py-3 align-middle">
                      <button
                        type="button"
                        onClick={() => setPreviewTarget(item)}
                        aria-label={`Xem nhanh Banner ${item.titleVi}`}
                        className="group relative block aspect-video w-32 cursor-pointer overflow-hidden rounded-xl border border-brand-primary/15 bg-surface-soft shadow-xs"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.imageUrlVi}
                          alt={item.titleVi}
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                      </button>
                    </td>

                    <td className="px-4 py-3 align-middle">
                      <button
                        type="button"
                        onClick={() => setPreviewTarget(item)}
                        className="cursor-pointer text-left hover:underline"
                      >
                        <p className="font-semibold text-brand-primary">{item.titleVi}</p>
                        <p className="mt-0.5 text-xs text-text-main/65">{item.titleEn}</p>
                      </button>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <ModeBadge displayMode={item.displayMode} />
                        {item.mobileImageUrlVi ? (
                          <span className="rounded-md bg-surface-soft px-2 py-0.5 text-[11px] font-medium text-text-main/75">
                            Có ảnh Mobile
                          </span>
                        ) : null}
                      </div>
                    </td>

                    <td className="px-4 py-3 align-middle">
                      <div className="flex flex-col items-start gap-2">
                        <StatusBadge item={item} />
                        <button
                          type="button"
                          onClick={() => void handleQuickToggle(item)}
                          disabled={isBusy}
                          className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg border border-brand-primary/20 px-2.5 text-xs font-semibold text-brand-primary hover:bg-brand-primary/10 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {item.isActive ? 'Tắt nhanh' : 'Bật hiển thị'}
                        </button>
                      </div>
                    </td>

                    <td className="px-4 py-3 align-middle text-xs text-text-main/80">
                      {!item.startAt && !item.endAt ? (
                        <span className="text-text-main/60">Luôn hiển thị (khi bật)</span>
                      ) : (
                        <div className="space-y-1">
                          {item.startAt ? (
                            <p>
                              <span className="font-semibold text-text-main">Bắt đầu:</span>{' '}
                              {formatVnDateTime(item.startAt)}
                            </p>
                          ) : null}
                          {item.endAt ? (
                            <p>
                              <span className="font-semibold text-text-main">Kết thúc:</span>{' '}
                              {formatVnDateTime(item.endAt)}
                            </p>
                          ) : null}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 text-right align-middle">
                      <div className="inline-flex items-center justify-end gap-2">
                        <Link
                          href={`/banners/${item.id}`}
                          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/20 px-3.5 text-xs font-semibold text-brand-primary hover:bg-brand-primary/10"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Sửa</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Xóa Banner ${item.titleVi}`}
                          className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal xem nhanh Banner */}
      {previewTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="banner-preview-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-surface p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-brand-primary/10 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <ModeBadge displayMode={previewTarget.displayMode} />
                  <StatusBadge item={previewTarget} />
                </div>
                <h2
                  id="banner-preview-title"
                  className="mt-2 text-xl font-bold text-brand-primary"
                >
                  {previewTarget.titleVi}
                </h2>
                <p className="text-sm text-text-main/70">{previewTarget.titleEn}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTarget(null)}
                aria-label="Đóng xem nhanh"
                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-text-main/70 hover:bg-surface-soft"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-text-main/60">
                    Ảnh Desktop (VI)
                  </p>
                  <div className="aspect-video overflow-hidden rounded-xl border border-brand-primary/15 bg-surface-soft">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewTarget.imageUrlVi}
                      alt={previewTarget.titleVi}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
                {previewTarget.imageUrlEn ? (
                  <div>
                    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-text-main/60">
                      Ảnh Desktop (EN)
                    </p>
                    <div className="aspect-video overflow-hidden rounded-xl border border-brand-primary/15 bg-surface-soft">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={previewTarget.imageUrlEn}
                        alt={previewTarget.titleEn}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              {previewTarget.displayMode === 'IMAGE_WITH_OVERLAY' ? (
                <div className="rounded-xl bg-surface-soft/75 p-4 text-sm">
                  <p className="font-semibold text-brand-primary">Nội dung phủ trên ảnh</p>
                  <dl className="mt-2 grid gap-2 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-text-main/60">Nhãn nhỏ (VI / EN)</dt>
                      <dd className="font-medium">
                        {previewTarget.badgeVi || '—'} / {previewTarget.badgeEn || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-text-main/60">Căn lề</dt>
                      <dd className="font-medium">
                        {previewTarget.textAlign === 'CENTER' ? 'Căn giữa' : 'Căn trái'}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-text-main/60">Mô tả ngắn (VI)</dt>
                      <dd>{previewTarget.subtitleVi || '—'}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-text-main/60">Mô tả ngắn (EN)</dt>
                      <dd>{previewTarget.subtitleEn || '—'}</dd>
                    </div>
                  </dl>
                </div>
              ) : null}

              <div className="grid gap-3 rounded-xl border border-brand-primary/12 p-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-text-main/60">Nút chính / Link ảnh</p>
                  <p className="mt-0.5 font-semibold text-brand-primary">
                    {previewTarget.ctaLabelVi || '(Bấm trực tiếp vào ảnh)'}
                  </p>
                  {previewTarget.ctaHref ? (
                    <p className="mt-0.5 flex items-center gap-1 break-all text-xs text-brand-secondary">
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{previewTarget.ctaHref}</span>
                    </p>
                  ) : null}
                </div>
                <div>
                  <p className="text-xs text-text-main/60">Nút phụ (PC/Laptop)</p>
                  <p className="mt-0.5 font-semibold text-brand-primary">
                    {previewTarget.secondaryCtaLabelVi || '—'}
                  </p>
                  {previewTarget.secondaryCtaHref ? (
                    <p className="mt-0.5 break-all text-xs text-brand-secondary">
                      {previewTarget.secondaryCtaHref}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-brand-primary/10 pt-4">
              <button
                type="button"
                onClick={() => setPreviewTarget(null)}
                className="min-h-11 cursor-pointer rounded-xl border border-brand-primary/20 px-4 text-sm font-semibold text-text-main hover:bg-surface-soft"
              >
                Đóng
              </button>
              <Link
                href={`/banners/${previewTarget.id}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white hover:bg-brand-primary/90"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
                <span>Chỉnh sửa Banner</span>
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      {/* Modal xác nhận xóa mềm */}
      {deleteTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="banner-delete-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-xl">
            <h2 id="banner-delete-title" className="text-lg font-bold text-brand-primary">
              Xác nhận xóa Banner
            </h2>
            <p className="mt-2 text-sm text-text-main/80">
              Bạn có chắc chắn muốn ẩn và chuyển Banner{' '}
              <strong className="text-brand-primary">&ldquo;{deleteTarget.titleVi}&rdquo;</strong>{' '}
              khỏi danh sách hiển thị?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="min-h-11 cursor-pointer rounded-xl border border-brand-primary/20 px-4 text-sm font-semibold text-text-main hover:bg-surface-soft disabled:opacity-60"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={deleting}
                className="min-h-11 cursor-pointer rounded-xl bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? 'Đang xóa...' : 'Xóa Banner'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
