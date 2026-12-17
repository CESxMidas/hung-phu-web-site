'use client';

import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Mail,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import type {
  ContactRecord,
  ContactStatus,
  PaginatedContactsResponse,
} from '@hungphu/shared';
import { useAdminSession } from '@/components/AdminSessionProvider';
import { TableSkeleton } from '@/components/ui/Skeletons';
import { ApiError, apiFetch } from '@/lib/api-client';
import { usePageTitle } from '@/lib/use-page-title';
import { formatVnDateTime } from '@/lib/vn-datetime';

type ContactStatusFilter = 'ALL' | ContactStatus;

function ContactStatusBadge({ status }: { status: ContactStatus }) {
  if (status === 'EMAIL_FAILED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-800">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Lỗi gửi mail</span>
      </span>
    );
  }
  if (status === 'PROCESSED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-brand-primary">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Đã xử lý</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">
      Mới
    </span>
  );
}

export default function AdminContactsPage() {
  usePageTitle('Liên hệ');
  const { user } = useAdminSession();

  const [statusFilter, setStatusFilter] = useState<ContactStatusFilter>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState<PaginatedContactsResponse>({
    items: [],
    total: 0,
    page: 1,
    pageSize: 12,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [detailTarget, setDetailTarget] = useState<ContactRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContactRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const canManage = user.role === 'ADMIN' || user.permissions.includes('MANAGE_CONTACTS');
  const isAdmin = user.role === 'ADMIN';

  const loadContacts = useCallback(
    async (nextStatus: ContactStatusFilter, nextSearch: string, nextPage: number) => {
      const params = new URLSearchParams();
      if (nextStatus !== 'ALL') {
        params.set('status', nextStatus);
      }
      if (nextSearch.trim()) {
        params.set('q', nextSearch.trim());
      }
      params.set('page', String(nextPage));
      params.set('pageSize', '12');

      const res = await apiFetch<PaginatedContactsResponse>(
        `/admin/contacts?${params.toString()}`
      );
      setData(res);
    },
    []
  );

  useEffect(() => {
    let active = true;

    async function init(): Promise<void> {
      if (!canManage) {
        if (active) {
          setErrorMessage('Bạn không có quyền quản lý Liên hệ.');
          setLoading(false);
        }
        return;
      }

      try {
        const params = new URLSearchParams();
        if (statusFilter !== 'ALL') {
          params.set('status', statusFilter);
        }
        if (activeSearch.trim()) {
          params.set('q', activeSearch.trim());
        }
        params.set('page', String(page));
        params.set('pageSize', '12');

        const res = await apiFetch<PaginatedContactsResponse>(
          `/admin/contacts?${params.toString()}`
        );
        if (active) {
          setData(res);
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof ApiError ? error.message : 'Không thể tải danh sách liên hệ.'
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
  }, [activeSearch, canManage, page, statusFilter]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key !== 'Escape') {
        return;
      }
      if (deleteTarget && !deleting) {
        setDeleteTarget(null);
      } else if (detailTarget) {
        setDetailTarget(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deleteTarget, deleting, detailTarget]);

  async function handleUpdateStatus(
    item: ContactRecord,
    nextStatus: 'NEW' | 'PROCESSED'
  ): Promise<void> {
    setBusyId(item.id);
    try {
      const updated = await apiFetch<ContactRecord>(`/admin/contacts/${item.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setDetailTarget((prev) => (prev?.id === updated.id ? updated : prev));
      toast.success(
        nextStatus === 'PROCESSED'
          ? 'Đã đánh dấu yêu cầu là Đã xử lý.'
          : 'Đã mở lại yêu cầu về trạng thái Mới.'
      );
      await loadContacts(statusFilter, activeSearch, page);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không thể cập nhật trạng thái.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleRetryEmail(item: ContactRecord): Promise<void> {
    setBusyId(item.id);
    try {
      const updated = await apiFetch<ContactRecord>(`/admin/contacts/${item.id}/retry-email`, {
        method: 'POST',
      });
      setDetailTarget((prev) => (prev?.id === updated.id ? updated : prev));
      toast.success('Đã gửi lại email thông báo thành công.');
      await loadContacts(statusFilter, activeSearch, page);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Gửi lại email vẫn chưa thành công.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!deleteTarget) {
      return;
    }
    setDeleting(true);
    try {
      await apiFetch<{ message: string }>(`/admin/contacts/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      toast.success(`Đã xóa yêu cầu liên hệ của "${deleteTarget.fullName}".`);
      if (detailTarget?.id === deleteTarget.id) {
        setDetailTarget(null);
      }
      setDeleteTarget(null);
      await loadContacts(statusFilter, activeSearch, page);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Không thể xóa yêu cầu liên hệ.');
    } finally {
      setDeleting(false);
    }
  }

  const filterTabs: Array<{ value: ContactStatusFilter; label: string }> = [
    { value: 'ALL', label: 'Tất cả' },
    { value: 'NEW', label: 'Mới' },
    { value: 'EMAIL_FAILED', label: 'Lỗi gửi mail' },
    { value: 'PROCESSED', label: 'Đã xử lý' },
  ];

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-brand-primary">Quản lý Liên hệ</h1>
            <p className="mt-1 text-sm text-text-main/75">
              Theo dõi yêu cầu từ cư dân và khách hàng, thử gửi lại email lỗi và cập nhật tiến độ
              xử lý.
            </p>
          </div>
          <p className="text-xs font-semibold text-text-main/70">
            Tổng cộng: <strong className="text-brand-primary">{data.total}</strong> yêu cầu
          </p>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc trạng thái">
            {filterTabs.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value);
                  setPage(1);
                }}
                className={`min-h-11 cursor-pointer rounded-xl px-4 text-xs font-semibold transition-colors ${
                  statusFilter === tab.value
                    ? 'bg-brand-primary text-white'
                    : 'border border-brand-primary/15 bg-surface text-text-main hover:bg-surface-soft'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              setActiveSearch(searchInput.trim());
              setPage(1);
            }}
            className="flex w-full gap-2 lg:max-w-sm"
          >
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-main/50"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Tìm kiếm liên hệ"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Tìm tên, SĐT, email, chủ đề..."
                className="min-h-11 w-full rounded-xl border border-brand-primary/20 bg-surface pl-10 pr-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-11 cursor-pointer items-center rounded-xl bg-brand-secondary px-4 text-xs font-semibold text-white hover:bg-brand-secondary/90"
            >
              Tìm
            </button>
          </form>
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
        ) : data.items.length === 0 ? (
          <div className="rounded-2xl border border-brand-primary/12 bg-surface p-10 text-center">
            <Mail className="mx-auto h-8 w-8 text-brand-primary/40" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-text-main">
              Chưa có yêu cầu liên hệ nào phù hợp.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card View (< 768px) */}
            <div className="grid gap-3 md:hidden">
              {data.items.map((item) => {
                const isBusy = busyId === item.id;
                return (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-brand-primary/12 bg-surface p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-bold text-brand-primary">
                          {item.fullName}
                        </h2>
                        <p className="mt-0.5 text-xs font-medium text-text-main">{item.phone}</p>
                        {item.email ? (
                          <p className="truncate text-xs text-text-main/70">{item.email}</p>
                        ) : null}
                      </div>
                      <ContactStatusBadge status={item.status} />
                    </div>

                    <p className="mt-3 line-clamp-2 text-sm font-semibold text-text-main">
                      {item.subject}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-text-main/75">{item.message}</p>
                    <p className="mt-2 text-[11px] text-text-main/60">
                      Gửi lúc: {formatVnDateTime(item.createdAt)}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-brand-primary/10 pt-3">
                      <button
                        type="button"
                        onClick={() => setDetailTarget(item)}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/20 px-3 text-xs font-semibold text-brand-primary hover:bg-surface-soft"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Chi tiết</span>
                      </button>

                      {item.status === 'EMAIL_FAILED' ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleRetryEmail(item)}
                          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-amber-100 px-3 text-xs font-semibold text-amber-900 hover:bg-amber-200 disabled:opacity-50"
                        >
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Gửi lại mail</span>
                        </button>
                      ) : null}

                      {item.status !== 'PROCESSED' ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleUpdateStatus(item, 'PROCESSED')}
                          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-brand-primary px-3 text-xs font-semibold text-white hover:bg-brand-primary/90 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Đã xử lý</span>
                        </button>
                      ) : null}

                      {isAdmin ? (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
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
              <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-brand-primary/10 bg-surface-soft/75 text-xs font-semibold text-text-main/70">
                    <th className="px-4 py-3.5">Người gửi</th>
                    <th className="px-4 py-3.5">Chủ đề & Nội dung</th>
                    <th className="px-4 py-3.5">Trạng thái</th>
                    <th className="px-4 py-3.5">Thời gian gửi</th>
                    <th className="px-4 py-3.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-primary/10">
                  {data.items.map((item) => {
                    const isBusy = busyId === item.id;
                    return (
                      <tr key={item.id} className="transition-colors hover:bg-surface-soft/45">
                        <td className="px-4 py-3.5 align-middle">
                          <button
                            type="button"
                            onClick={() => setDetailTarget(item)}
                            className="cursor-pointer text-left hover:underline"
                          >
                            <p className="font-semibold text-brand-primary">{item.fullName}</p>
                            <p className="text-xs text-text-main">{item.phone}</p>
                            {item.email ? (
                              <p className="text-xs text-text-main/65">{item.email}</p>
                            ) : null}
                          </button>
                        </td>

                        <td className="max-w-xs px-4 py-3.5 align-middle">
                          <button
                            type="button"
                            onClick={() => setDetailTarget(item)}
                            className="w-full cursor-pointer text-left"
                          >
                            <p className="truncate font-semibold text-text-main">{item.subject}</p>
                            <p className="mt-0.5 truncate text-xs text-text-main/70">
                              {item.message}
                            </p>
                          </button>
                        </td>

                        <td className="px-4 py-3.5 align-middle">
                          <ContactStatusBadge status={item.status} />
                        </td>

                        <td className="px-4 py-3.5 align-middle text-xs text-text-main/75">
                          {formatVnDateTime(item.createdAt)}
                        </td>

                        <td className="px-4 py-3.5 text-right align-middle">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDetailTarget(item)}
                              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/20 px-3 text-xs font-semibold text-brand-primary hover:bg-surface-soft"
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Xem</span>
                            </button>

                            {item.status === 'EMAIL_FAILED' ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleRetryEmail(item)}
                                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-amber-100 px-3 text-xs font-semibold text-amber-900 hover:bg-amber-200 disabled:opacity-50"
                              >
                                {isBusy ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                ) : (
                                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                <span>Gửi lại mail</span>
                              </button>
                            ) : null}

                            {item.status !== 'PROCESSED' ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleUpdateStatus(item, 'PROCESSED')}
                                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-brand-primary px-3 text-xs font-semibold text-white hover:bg-brand-primary/90 disabled:opacity-50"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Đã xử lý</span>
                              </button>
                            ) : null}

                            {isAdmin ? (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(item)}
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

            {data.totalPages > 1 ? (
              <nav
                aria-label="Phân trang liên hệ"
                className="flex flex-wrap items-center justify-center gap-2 pt-2"
              >
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-xs font-semibold text-brand-primary hover:bg-surface-soft disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Trước</span>
                </button>
                <span className="px-2 text-xs font-semibold text-text-main">
                  Trang {data.page} / {data.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= data.totalPages}
                  onClick={() => setPage((prev) => Math.min(data.totalPages, prev + 1))}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-xl border border-brand-primary/20 bg-surface px-3.5 text-xs font-semibold text-brand-primary hover:bg-surface-soft disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span>Sau</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </nav>
            ) : null}
          </>
        )}
      </div>

      {/* Modal xem chi tiết liên hệ */}
      {detailTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-detail-title"
          onClick={() => setDetailTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-brand-primary/15 bg-surface shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-brand-primary/10 px-6 py-4">
              <div className="min-w-0">
                <ContactStatusBadge status={detailTarget.status} />
                <h2
                  id="contact-detail-title"
                  className="mt-2 truncate text-lg font-bold text-brand-primary"
                >
                  {detailTarget.subject}
                </h2>
                <p className="text-xs text-text-main/65">
                  Gửi lúc {formatVnDateTime(detailTarget.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                aria-label="Đóng chi tiết liên hệ"
                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-brand-primary/15 text-text-main/70 hover:bg-surface-soft"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-sm">
              <dl className="grid gap-3 rounded-xl border border-brand-primary/10 bg-surface-soft/55 p-4 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-text-main/60">Họ và tên</dt>
                  <dd className="mt-0.5 font-semibold text-text-main">{detailTarget.fullName}</dd>
                </div>
                <div>
                  <dt className="text-text-main/60">Số điện thoại</dt>
                  <dd className="mt-0.5 font-semibold text-text-main">{detailTarget.phone}</dd>
                </div>
                <div>
                  <dt className="text-text-main/60">Email</dt>
                  <dd className="mt-0.5 break-all font-medium text-text-main">
                    {detailTarget.email || 'Không cung cấp'}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-main/60">Địa chỉ IP</dt>
                  <dd className="mt-0.5 font-mono text-text-main/80">
                    {detailTarget.ipAddress || 'unknown'}
                  </dd>
                </div>
              </dl>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-text-main/60">
                  Nội dung tin nhắn
                </p>
                <div className="mt-2 whitespace-pre-wrap break-words rounded-xl border border-brand-primary/12 bg-surface p-4 text-sm leading-relaxed text-text-main">
                  {detailTarget.message}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-brand-primary/10 bg-surface px-6 py-4">
              {detailTarget.status === 'EMAIL_FAILED' ? (
                <button
                  type="button"
                  disabled={busyId === detailTarget.id}
                  onClick={() => void handleRetryEmail(detailTarget)}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-amber-100 px-4 text-sm font-semibold text-amber-900 hover:bg-amber-200 disabled:opacity-50"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>Thử gửi lại email</span>
                </button>
              ) : null}

              {detailTarget.status !== 'PROCESSED' ? (
                <button
                  type="button"
                  disabled={busyId === detailTarget.id}
                  onClick={() => void handleUpdateStatus(detailTarget, 'PROCESSED')}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white hover:bg-brand-primary/90 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Đánh dấu đã xử lý</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busyId === detailTarget.id}
                  onClick={() => void handleUpdateStatus(detailTarget, 'NEW')}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/20 px-4 text-sm font-semibold text-brand-primary hover:bg-surface-soft disabled:opacity-50"
                >
                  <span>Mở lại (Mới)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-brand-primary/20 px-4 text-sm font-medium text-text-main hover:bg-surface-soft"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Modal xác nhận xóa (ADMIN) */}
      {deleteTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-brand-primary/15 bg-surface p-6 shadow-xl">
            <h2 className="text-lg font-bold text-brand-primary">Xác nhận xóa liên hệ</h2>
            <p className="mt-2 text-sm text-text-main/80">
              Bạn có chắc chắn muốn xóa vĩnh viễn yêu cầu liên hệ của{' '}
              <strong>{deleteTarget.fullName}</strong>?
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
                {deleting ? 'Đang xóa...' : 'Xóa vĩnh viễn'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
