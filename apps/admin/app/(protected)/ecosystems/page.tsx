'use client';

import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  ExternalLink,
  Eye,
  Globe,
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
import type { Brand } from '@hungphu/shared';
import { TableSkeleton } from '@/components/ui/Skeletons';
import { ApiError, apiFetch } from '@/lib/api-client';
import { usePageTitle } from '@/lib/use-page-title';
import {
  formatVnDateTime,
  formatVnShortDateTime,
  isFutureDate,
} from '@/lib/vn-datetime';

const WEB_BASE_URL = (process.env.NEXT_PUBLIC_WEB_URL ?? 'http://localhost:3000').replace(
  /\/+$/,
  ''
);

function getEcosystemStatus(item: Brand): 'VISIBLE' | 'SCHEDULED' | 'HIDDEN' {
  if (!item.isActive) {
    return 'HIDDEN';
  }
  if (isFutureDate(item.scheduledAt)) {
    return 'SCHEDULED';
  }
  return 'VISIBLE';
}

export default function EcosystemsPage() {
  usePageTitle('Hệ sinh thái');
  const router = useRouter();
  const [items, setItems] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [previewTarget, setPreviewTarget] = useState<Brand | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Brand | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadData(): Promise<void> {
      try {
        const data = await apiFetch<Brand[]>('/admin/brands');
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
          error instanceof ApiError ? error.message : 'Không thể tải danh sách Hệ sinh thái.'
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

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return items;
    }
    return items.filter(
      (item) =>
        item.nameVi.toLowerCase().includes(q) ||
        item.nameEn.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  async function handleToggleActive(item: Brand): Promise<void> {
    setBusyId(item.id);
    const currentStatus = getEcosystemStatus(item);
    const nextIsActive = currentStatus === 'HIDDEN';

    try {
      const updated = await apiFetch<Brand>(`/admin/brands/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          isActive: nextIsActive,
          scheduledAt: null,
        }),
      });
      setItems((prev) => prev.map((entry) => (entry.id === item.id ? updated : entry)));
      toast.success(
        nextIsActive ? `Đã hiển thị "${item.nameVi}" ngay trên website.` : `Đã ẩn "${item.nameVi}".`
      );
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không thể đổi trạng thái hiển thị.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleMove(index: number, direction: -1 | 1): Promise<void> {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length || reordering) {
      return;
    }

    const nextList = [...items];
    const [moved] = nextList.splice(index, 1);
    if (!moved) {
      return;
    }
    nextList.splice(targetIndex, 0, moved);

    const payload = nextList.map((entry, idx) => ({
      id: entry.id,
      sortOrder: idx + 1,
    }));

    setReordering(true);
    setItems(
      nextList.map((entry, idx) => ({
        ...entry,
        sortOrder: idx + 1,
      }))
    );

    try {
      const updated = await apiFetch<Brand[]>('/admin/brands/reorder', {
        method: 'PATCH',
        body: JSON.stringify({ items: payload }),
      });
      setItems(updated);
      toast.success('Đã cập nhật thứ tự hiển thị.');
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không thể cập nhật thứ tự.');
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
      await apiFetch<{ message: string }>(`/admin/brands/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      setItems((prev) => prev.filter((entry) => entry.id !== deleteTarget.id));
      toast.success(`Đã xóa "${deleteTarget.nameVi}".`);
      setDeleteTarget(null);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không thể xóa Hệ sinh thái.');
    } finally {
      setDeleting(false);
    }
  }

  const isFiltered = searchQuery.trim().length > 0;

  function renderStatusButton(item: Brand) {
    const status = getEcosystemStatus(item);

    if (status === 'SCHEDULED') {
      return (
        <button
          type="button"
          role="switch"
          aria-checked={true}
          disabled={busyId === item.id}
          onClick={() => void handleToggleActive(item)}
          title="Bấm để chuyển sang Đang ẩn"
          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-blue-50 px-3 text-xs font-semibold text-brand-secondary transition-colors hover:bg-blue-100"
        >
          <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Hẹn giờ ({formatVnShortDateTime(item.scheduledAt)} VN)</span>
        </button>
      );
    }

    if (status === 'VISIBLE') {
      return (
        <button
          type="button"
          role="switch"
          aria-checked={true}
          disabled={busyId === item.id}
          onClick={() => void handleToggleActive(item)}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-emerald-50 px-3 text-xs font-semibold text-brand-primary transition-colors hover:bg-emerald-100"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-brand-primary" />
          <span>Đang hiển thị</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        role="switch"
        aria-checked={false}
        disabled={busyId === item.id}
        onClick={() => void handleToggleActive(item)}
        className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-surface-soft px-3 text-xs font-semibold text-text-main/70 transition-colors hover:bg-brand-primary/10"
      >
        <span className="h-2.5 w-2.5 rounded-full bg-text-main/40" />
        <span>Đang ẩn</span>
      </button>
    );
  }

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-brand-primary">Quản lý Hệ sinh thái</h1>
            <p className="mt-1 text-sm text-text-main/75">
              Bấm vào tên hoặc ảnh để xem nhanh chi tiết. Mục thêm mới sẽ tự động lên đầu danh sách.
            </p>
          </div>

          <Link
            href="/ecosystems/new"
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-primary/90"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Thêm Hệ sinh thái</span>
          </Link>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-main/50"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Tìm theo tên hoặc slug..."
              className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface pl-10 pr-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
            />
          </div>
          <p className="text-xs text-text-main/65">
            Tổng cộng: <strong className="text-brand-primary">{items.length}</strong> đơn vị
          </p>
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
        ) : filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-brand-primary/12 bg-surface p-10 text-center">
            <p className="text-sm font-medium text-text-main">
              {isFiltered
                ? 'Không tìm thấy Hệ sinh thái nào khớp từ khóa.'
                : 'Chưa có Hệ sinh thái nào.'}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card View (< 768px) */}
            <div className="space-y-3 md:hidden">
              {filteredItems.map((item, idx) => (
                <motion.article
                  key={item.id}
                  layout
                  transition={{ duration: 0.2 }}
                  className="rounded-2xl border border-brand-primary/12 bg-surface p-4 shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => setPreviewTarget(item)}
                    className="flex w-full cursor-pointer items-center gap-3.5 text-left"
                  >
                    <div className="relative aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-lg border border-brand-primary/15 bg-surface-soft">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.logoUrl || '/images/hung-phu-building.jpg'}
                        alt={item.nameVi}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-brand-primary">{item.nameVi}</p>
                      <p className="truncate text-xs text-text-main/70">{item.nameEn}</p>
                      <p className="mt-1 truncate font-mono text-[11px] text-text-main/60">
                        /{item.slug}
                      </p>
                    </div>
                  </button>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-brand-primary/10 pt-3">
                    {renderStatusButton(item)}

                    <div className="flex items-center gap-1.5">
                      {!isFiltered ? (
                        <>
                          <button
                            type="button"
                            disabled={idx === 0 || reordering}
                            onClick={() => void handleMove(idx, -1)}
                            aria-label={`Đưa ${item.nameVi} lên`}
                            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-brand-primary/15 text-text-main/75 hover:bg-surface-soft disabled:opacity-35"
                          >
                            <ArrowUp className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === items.length - 1 || reordering}
                            onClick={() => void handleMove(idx, 1)}
                            aria-label={`Đưa ${item.nameVi} xuống`}
                            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-brand-primary/15 text-text-main/75 hover:bg-surface-soft disabled:opacity-35"
                          >
                            <ArrowDown className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </>
                      ) : null}

                      <Link
                        href={`/ecosystems/${item.id}`}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/20 px-3 text-xs font-semibold text-brand-primary hover:bg-surface-soft"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sửa</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Xóa</span>
                      </button>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>

            {/* Desktop Table View (>= 768px) */}
            <div className="hidden overflow-x-auto rounded-2xl border border-brand-primary/12 bg-surface shadow-sm md:block">
              <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-brand-primary/10 bg-surface-soft/75 text-xs font-semibold text-text-main/70">
                    <th className="px-4 py-3.5">Thứ tự</th>
                    <th className="px-4 py-3.5">Hệ sinh thái (bấm xem nhanh)</th>
                    <th className="px-4 py-3.5">Slug & Liên kết</th>
                    <th className="px-4 py-3.5">Trạng thái</th>
                    <th className="px-4 py-3.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-primary/10">
                  {filteredItems.map((item, idx) => (
                    <motion.tr
                      key={item.id}
                      layout
                      transition={{ duration: 0.22 }}
                      className="transition-colors hover:bg-surface-soft/45"
                    >
                      <td className="px-4 py-3.5 align-middle">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-surface-soft font-mono text-xs font-semibold text-brand-primary">
                            {item.sortOrder}
                          </span>
                          {!isFiltered ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0 || reordering}
                                onClick={() => void handleMove(idx, -1)}
                                aria-label={`Đưa ${item.nameVi} lên`}
                                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-brand-primary/15 text-text-main/75 transition-colors hover:bg-surface-soft hover:text-brand-primary disabled:opacity-35"
                              >
                                <ArrowUp className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === items.length - 1 || reordering}
                                onClick={() => void handleMove(idx, 1)}
                                aria-label={`Đưa ${item.nameVi} xuống`}
                                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-brand-primary/15 text-text-main/75 transition-colors hover:bg-surface-soft hover:text-brand-primary disabled:opacity-35"
                              >
                                <ArrowDown className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          ) : null}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-middle">
                        <button
                          type="button"
                          onClick={() => setPreviewTarget(item)}
                          className="group flex w-full cursor-pointer items-center gap-3.5 rounded-xl p-1 text-left transition-colors hover:bg-brand-primary/5 focus-visible:outline-2 focus-visible:outline-brand-primary"
                        >
                          <div className="relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-lg border border-brand-primary/15 bg-surface-soft">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.logoUrl || '/images/hung-phu-building.jpg'}
                              alt={item.nameVi}
                              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 truncate font-semibold text-brand-primary group-hover:underline">
                              <span className="truncate">{item.nameVi}</span>
                              <Eye
                                className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                                aria-hidden="true"
                              />
                            </p>
                            <p className="truncate text-xs text-text-main/70">{item.nameEn}</p>
                          </div>
                        </button>
                      </td>

                      <td className="px-4 py-3.5 align-middle">
                        <p className="font-mono text-xs text-text-main/80">{item.slug}</p>
                        {item.externalUrl ? (
                          <a
                            href={item.externalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-brand-secondary hover:underline"
                          >
                            <span>Website riêng</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="text-xs text-text-main/50">Trang nội bộ</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-middle">{renderStatusButton(item)}</td>

                      <td className="px-4 py-3.5 text-right align-middle">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/ecosystems/${item.id}`}
                            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/20 px-3 text-xs font-semibold text-brand-primary transition-colors hover:bg-surface-soft"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Sửa</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 px-3 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Xóa</span>
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Modal xem nhanh chi tiết Hệ sinh thái */}
      {previewTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-brand-primary/15 bg-surface shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-brand-primary/10 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-brand-primary">{previewTarget.nameVi}</h2>
                <p className="text-xs text-text-main/70">{previewTarget.nameEn}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTarget(null)}
                aria-label="Đóng xem nhanh"
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-text-main/70 hover:bg-surface-soft hover:text-brand-primary"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-brand-primary/12 bg-surface-soft">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewTarget.logoUrl || '/images/hung-phu-building.jpg'}
                  alt={previewTarget.nameVi}
                  className="h-full w-full object-cover"
                />
              </div>

              {previewTarget.galleryUrls && previewTarget.galleryUrls.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-brand-primary">
                    Thư viện ảnh ({previewTarget.galleryUrls.length} ảnh con)
                  </p>
                  <div className="flex gap-2.5 overflow-x-auto pb-1">
                    {previewTarget.galleryUrls.map((url, idx) => (
                      <div
                        key={url}
                        className="relative aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-lg border border-brand-primary/15 bg-surface-soft"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt={`${previewTarget.nameVi} - ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center gap-2 text-xs">
                {getEcosystemStatus(previewTarget) === 'VISIBLE' ? (
                  <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 font-semibold text-brand-primary">
                    Đang hiển thị công khai
                  </span>
                ) : getEcosystemStatus(previewTarget) === 'SCHEDULED' ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 font-semibold text-brand-secondary">
                    <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hẹn giờ: {formatVnDateTime(previewTarget.scheduledAt)} (UTC+7)</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full bg-surface-soft px-3 py-1 font-semibold text-text-main/75">
                    Đang ẩn / Nháp
                  </span>
                )}

                <span className="rounded-full bg-surface-soft px-3 py-1 font-mono text-text-main/75">
                  Thứ tự #{previewTarget.sortOrder}
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-brand-primary/10 bg-surface-soft/50 p-4">
                  <p className="text-xs font-semibold text-brand-primary">Mô tả tiếng Việt</p>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-text-main/85">
                    {previewTarget.descriptionVi}
                  </p>
                </div>
                <div className="rounded-xl border border-brand-primary/10 bg-surface-soft/50 p-4">
                  <p className="text-xs font-semibold text-brand-secondary">Mô tả tiếng Anh</p>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-text-main/85">
                    {previewTarget.descriptionEn}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-brand-primary/12 bg-surface-soft/50 p-4 text-xs space-y-2">
                <p className="font-semibold text-brand-primary">
                  Liên hệ, Giờ hoạt động &amp; Địa chỉ cơ sở
                </p>
                <p className="text-text-main/85">
                  <span className="font-medium text-text-main">SĐT liên hệ:</span>{' '}
                  {previewTarget.phone?.trim() ? (
                    <span className="font-semibold text-brand-primary">{previewTarget.phone}</span>
                  ) : (
                    <span className="italic text-text-main/60">Đang cập nhật</span>
                  )}
                </p>
                <p className="text-text-main/85">
                  <span className="font-medium text-text-main">Giờ hoạt động:</span>{' '}
                  {previewTarget.openingHoursVi?.trim() ? (
                    previewTarget.openingHoursVi
                  ) : (
                    <span className="italic text-text-main/60">Đang cập nhật</span>
                  )}
                </p>
                <p className="text-text-main/85">
                  <span className="font-medium text-text-main">Địa chỉ cơ sở:</span>{' '}
                  {previewTarget.addressVi?.trim() ? (
                    previewTarget.addressVi
                  ) : (
                    <span className="italic text-text-main/60">Đang cập nhật</span>
                  )}
                </p>
              </div>

              <div className="rounded-xl border border-brand-primary/12 bg-surface-soft/60 p-4 text-xs">
                <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-brand-primary">
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Slug & Đường dẫn công khai (Việt – Anh)</span>
                </p>
                <p className="font-mono text-text-main/85">Slug: {previewTarget.slug}</p>
                <p className="mt-1 font-mono text-text-main/80">
                  VI: /vi/he-sinh-thai/{previewTarget.slug}
                </p>
                <p className="mt-0.5 font-mono text-text-main/80">
                  EN: /en/ecosystems/{previewTarget.slug}
                </p>
                {previewTarget.externalUrl ? (
                  <a
                    href={previewTarget.externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex cursor-pointer items-center gap-1 font-semibold text-brand-secondary hover:underline"
                  >
                    <span>Website riêng: {previewTarget.externalUrl}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-brand-primary/10 px-6 py-4">
              <a
                href={`${WEB_BASE_URL}/vi/he-sinh-thai/${previewTarget.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-secondary/30 bg-surface px-4 text-sm font-semibold text-brand-secondary hover:bg-surface-soft"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span>Xem trên Web</span>
              </a>
              <Link
                href={`/ecosystems/${previewTarget.id}`}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white hover:bg-brand-primary/90"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
                <span>Chỉnh sửa</span>
              </Link>
              <button
                type="button"
                onClick={() => setPreviewTarget(null)}
                className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-brand-primary/20 px-4 text-sm font-medium text-text-main hover:bg-surface-soft"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Modal xác nhận xóa */}
      {deleteTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-brand-primary/15 bg-surface p-6 shadow-xl">
            <h2 className="text-lg font-bold text-brand-primary">Xác nhận xóa Hệ sinh thái</h2>
            <p className="mt-2 text-sm text-text-main/80">
              Bạn có chắc chắn muốn xóa <strong>{deleteTarget.nameVi}</strong> (
              <span className="font-mono text-xs">{deleteTarget.slug}</span>)? Các bài viết từng gắn
              với đơn vị này sẽ vẫn được giữ lại.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-brand-primary/20 px-4 text-sm font-medium text-text-main hover:bg-surface-soft"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
              >
                {deleting ? 'Đang xóa...' : 'Xóa vĩnh viễn'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
