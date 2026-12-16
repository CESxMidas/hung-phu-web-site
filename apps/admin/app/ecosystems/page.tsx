'use client';

import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { AuthUser, Brand } from '@hungphu/shared';
import { AdminShell } from '@/components/AdminShell';
import { PageShellSkeleton, TableSkeleton } from '@/components/ui/Skeletons';
import { ApiError, apiFetch } from '@/lib/api-client';
import { usePageTitle } from '@/lib/use-page-title';

export default function EcosystemsPage() {
  usePageTitle('Hệ sinh thái');
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [items, setItems] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Brand | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadData(): Promise<void> {
      try {
        const me = await apiFetch<{ user: AuthUser }>('/auth/me');
        if (!active) {
          return;
        }
        setUser(me.user);

        if (me.user.role !== 'ADMIN' && !me.user.permissions.includes('MANAGE_BRANDS')) {
          setErrorMessage('Bạn không có quyền quản lý Hệ sinh thái.');
          return;
        }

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
    const nextActive = !item.isActive;
    try {
      const updated = await apiFetch<Brand>(`/admin/brands/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: nextActive }),
      });
      setItems((prev) => prev.map((entry) => (entry.id === item.id ? updated : entry)));
      toast.success(
        nextActive ? `Đã hiển thị "${item.nameVi}" trên website.` : `Đã ẩn "${item.nameVi}".`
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
      await apiFetch<{ deleted: boolean; id: string }>(`/admin/brands/${deleteTarget.id}`, {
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

  if (loading && !user) {
    return <PageShellSkeleton />;
  }

  if (!user) {
    return null;
  }

  const isFiltered = searchQuery.trim().length > 0;

  return (
    <AdminShell user={user}>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-brand-primary">Quản lý Hệ sinh thái</h1>
            <p className="mt-1 text-sm text-text-main/75">
              Cập nhật nội dung song ngữ, ảnh đại diện 4:3, thứ tự và trạng thái hiển thị trên website công khai.
            </p>
          </div>

          <Link
            href="/ecosystems/new"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-primary/90"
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
          <div className="overflow-x-auto rounded-2xl border border-brand-primary/12 bg-surface shadow-sm">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-brand-primary/10 bg-surface-soft/75 text-xs font-semibold text-text-main/70">
                  <th className="px-4 py-3.5">Thứ tự</th>
                  <th className="px-4 py-3.5">Hệ sinh thái</th>
                  <th className="px-4 py-3.5">Slug & Liên kết</th>
                  <th className="px-4 py-3.5">Hiển thị</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-primary/10">
                {filteredItems.map((item, idx) => (
                  <tr
                    key={item.id}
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
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-brand-primary/15 text-text-main/75 transition-colors hover:bg-surface-soft hover:text-brand-primary disabled:opacity-35"
                            >
                              <ArrowUp className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === items.length - 1 || reordering}
                              onClick={() => void handleMove(idx, 1)}
                              aria-label={`Đưa ${item.nameVi} xuống`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-brand-primary/15 text-text-main/75 transition-colors hover:bg-surface-soft hover:text-brand-primary disabled:opacity-35"
                            >
                              <ArrowDown className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-middle">
                      <div className="flex items-center gap-3.5">
                        <div className="relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-lg border border-brand-primary/15 bg-surface-soft">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.logoUrl || '/images/hung-phu-building.jpg'}
                            alt={item.nameVi}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-brand-primary">{item.nameVi}</p>
                          <p className="truncate text-xs text-text-main/70">{item.nameEn}</p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-middle">
                      <p className="font-mono text-xs text-text-main/80">{item.slug}</p>
                      {item.externalUrl ? (
                        <a
                          href={item.externalUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-brand-secondary hover:underline"
                        >
                          <span>Website riêng</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-xs text-text-main/50">Trang nội bộ</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-middle">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={item.isActive}
                        disabled={busyId === item.id}
                        onClick={() => void handleToggleActive(item)}
                        className={`inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-xs font-semibold transition-colors ${
                          item.isActive
                            ? 'bg-emerald-50 text-brand-primary hover:bg-emerald-100'
                            : 'bg-surface-soft text-text-main/70 hover:bg-brand-primary/10'
                        }`}
                      >
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            item.isActive ? 'bg-brand-primary' : 'bg-text-main/40'
                          }`}
                        />
                        <span>{item.isActive ? 'Đang hiện' : 'Đang ẩn'}</span>
                      </button>
                    </td>

                    <td className="px-4 py-3.5 text-right align-middle">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/ecosystems/${item.id}`}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-brand-primary/20 px-3 text-xs font-semibold text-brand-primary transition-colors hover:bg-surface-soft"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Sửa</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-red-200 px-3 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Xóa</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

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
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-brand-primary/20 px-4 text-sm font-medium text-text-main hover:bg-surface-soft"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
              >
                {deleting ? 'Đang xóa...' : 'Xóa vĩnh viễn'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
