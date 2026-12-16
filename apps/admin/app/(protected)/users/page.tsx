'use client';

import {
  Check,
  Copy,
  Link2,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Search,
  Unlock,
  X,
} from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, Suspense, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  type AuthUser,
  CreateUserRequestSchema,
  PERMISSION_LABELS,
  PERMISSIONS,
  type Permission,
  UpdateUserRequestSchema,
  type UserRole,
  UserRoleSchema,
  type UserStatusFilter,
  UserStatusFilterSchema,
} from '@hungphu/shared';
import { Button } from '@hungphu/ui';
import { useAdminSession } from '@/components/AdminSessionProvider';
import { TableSkeleton } from '@/components/ui/Skeletons';
import { ApiError, apiFetch } from '@/lib/api-client';
import { usePageTitle } from '@/lib/use-page-title';

interface StaffRow extends AuthUser {
  hasPassword: boolean;
  createdAt: string;
}

function UsersPageContent() {
  usePageTitle('Quản lý nhân viên');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user: me } = useAdminSession();

  const rawSearch = searchParams.get('search') ?? '';
  const parsedRole = UserRoleSchema.safeParse(searchParams.get('role') ?? '');
  const activeRole: UserRole | 'ALL' = parsedRole.success ? parsedRole.data : 'ALL';
  const parsedStatus = UserStatusFilterSchema.safeParse(searchParams.get('status') ?? '');
  const activeStatus: UserStatusFilter | 'ALL' = parsedStatus.success ? parsedStatus.data : 'ALL';

  const [users, setUsers] = useState<StaffRow[]>([]);
  const [searchInput, setSearchInput] = useState(rawSearch);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Modal tạo nhân viên (Cách A)
  const [createOpen, setCreateOpen] = useState(false);
  const [createFullName, setCreateFullName] = useState('');
  const [createEmail, setCreateEmail] = useState('');
  const [createRole, setCreateRole] = useState<UserRole>('EDITOR');
  const [createPermissions, setCreatePermissions] = useState<Permission[]>(['MANAGE_POSTS']);
  const [creating, setCreating] = useState(false);

  // Hộp thoại link mời dev
  const [inviteModalUrl, setInviteModalUrl] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Modal sửa nhân viên
  const [editTarget, setEditTarget] = useState<StaffRow | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('EDITOR');
  const [editPermissions, setEditPermissions] = useState<Permission[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);

  const buildApiPath = useCallback(
    (keyword: string, role: UserRole | 'ALL', status: UserStatusFilter | 'ALL'): string => {
      const params = new URLSearchParams();
      if (keyword.trim()) {
        params.set('search', keyword.trim());
      }
      if (role !== 'ALL') {
        params.set('role', role);
      }
      if (status !== 'ALL') {
        params.set('status', status);
      }
      const qs = params.toString();
      return qs ? `/users?${qs}` : '/users';
    },
    []
  );

  const refreshList = useCallback(async (): Promise<void> => {
    const list = await apiFetch<StaffRow[]>(buildApiPath(rawSearch, activeRole, activeStatus));
    setUsers(list);
  }, [activeRole, activeStatus, buildApiPath, rawSearch]);

  function updateQueryParams(
    nextSearch: string,
    nextRole: UserRole | 'ALL',
    nextStatus: UserStatusFilter | 'ALL'
  ): void {
    const params = new URLSearchParams();
    if (nextSearch.trim()) {
      params.set('search', nextSearch.trim());
    }
    if (nextRole !== 'ALL') {
      params.set('role', nextRole);
    }
    if (nextStatus !== 'ALL') {
      params.set('status', nextStatus);
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  useEffect(() => {
    let active = true;

    async function init(): Promise<void> {
      if (me.role !== 'ADMIN') {
        toast.error('Chỉ Quản trị viên (ADMIN) mới có quyền quản lý nhân viên.');
        router.replace('/dashboard');
        return;
      }

      try {
        const list = await apiFetch<StaffRow[]>(
          buildApiPath(rawSearch, activeRole, activeStatus)
        );
        if (active) {
          setUsers(list);
        }
      } catch (error) {
        if (active && error instanceof ApiError && error.status === 401) {
          router.replace('/login');
          return;
        }
        if (active) {
          toast.error(error instanceof Error ? error.message : 'Không thể tải danh sách nhân viên.');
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
  }, [activeRole, activeStatus, buildApiPath, me.role, rawSearch, router]);

  function handleSearchSubmit(event: FormEvent): void {
    event.preventDefault();
    updateQueryParams(searchInput, activeRole, activeStatus);
  }

  function togglePermission(
    perm: Permission,
    list: Permission[],
    setter: (next: Permission[]) => void
  ): void {
    if (list.includes(perm)) {
      setter(list.filter((item) => item !== perm));
    } else {
      setter([...list, perm]);
    }
  }

  async function handleCreateSubmit(event: FormEvent): Promise<void> {
    event.preventDefault();
    const parsed = CreateUserRequestSchema.safeParse({
      fullName: createFullName,
      email: createEmail,
      role: createRole,
      permissions: createRole === 'ADMIN' ? [] : createPermissions,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Thông tin chưa hợp lệ.');
      return;
    }

    setCreating(true);
    try {
      const res = await apiFetch<{ user: StaffRow; devInviteUrl?: string; mailSent?: boolean }>(
        '/users',
        {
          method: 'POST',
          body: JSON.stringify(parsed.data),
        }
      );
      if (res.mailSent === false && res.devInviteUrl) {
        toast.warning(
          `Đã tạo nhân viên ${res.user.fullName} (chưa gửi được email ở chế độ dev) — hãy copy link kích hoạt.`
        );
      } else {
        toast.success(`Đã tạo lời mời cho ${res.user.fullName}.`);
      }
      setCreateOpen(false);
      setCreateFullName('');
      setCreateEmail('');
      setCreateRole('EDITOR');
      setCreatePermissions(['MANAGE_POSTS']);
      if (res.devInviteUrl) {
        setInviteModalUrl(res.devInviteUrl);
        setCopiedInvite(false);
      }
      await refreshList();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Tạo nhân viên thất bại.');
    } finally {
      setCreating(false);
    }
  }

  function openEditModal(row: StaffRow): void {
    setEditTarget(row);
    setEditFullName(row.fullName);
    setEditRole(row.role);
    setEditPermissions(row.permissions);
  }

  async function handleEditSubmit(event: FormEvent): Promise<void> {
    if (!editTarget) {
      return;
    }
    event.preventDefault();
    const parsed = UpdateUserRequestSchema.safeParse({
      fullName: editFullName,
      role: editRole,
      permissions: editRole === 'ADMIN' ? [] : editPermissions,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Thông tin cập nhật chưa hợp lệ.');
      return;
    }

    setSavingEdit(true);
    try {
      await apiFetch<StaffRow>(`/users/${editTarget.id}`, {
        method: 'PATCH',
        body: JSON.stringify(parsed.data),
      });
      toast.success('Đã cập nhật thông tin nhân viên.');
      setEditTarget(null);
      await refreshList();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Cập nhật thất bại.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleResendInvite(row: StaffRow): Promise<void> {
    setBusyId(row.id);
    try {
      const res = await apiFetch<{ message: string; devInviteUrl?: string; mailSent?: boolean }>(
        `/users/${row.id}/resend-invite`,
        {
          method: 'POST',
        }
      );
      if (res.mailSent === false && res.devInviteUrl) {
        toast.warning(res.message);
      } else {
        toast.success(res.message);
      }
      if (res.devInviteUrl) {
        setInviteModalUrl(res.devInviteUrl);
        setCopiedInvite(false);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Tạo lại link mời thất bại.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleActive(row: StaffRow): Promise<void> {
    setBusyId(row.id);
    try {
      await apiFetch<StaffRow>(`/users/${row.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !row.isActive }),
      });
      toast.success(row.isActive ? `Đã khóa ${row.fullName}.` : `Đã mở khóa ${row.fullName}.`);
      await refreshList();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Thao tác thất bại.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleCopyInvite(): Promise<void> {
    if (!inviteModalUrl) {
      return;
    }
    try {
      await navigator.clipboard.writeText(inviteModalUrl);
      setCopiedInvite(true);
      toast.success('Đã sao chép liên kết kích hoạt.');
    } catch {
      toast.error('Không thể tự động sao chép, vui lòng bôi đen và copy thủ công.');
    }
  }

  if (me.role !== 'ADMIN') {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">Quản lý nhân viên</h1>
          <p className="mt-1 text-sm text-text-main/80">
            Mời nhân viên mới qua liên kết kích hoạt (48 giờ) và phân quyền chi tiết từng mảng.
          </p>
        </div>

        <Button onClick={() => setCreateOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Thêm nhân viên</span>
        </Button>
      </div>

      <div className="mt-5 space-y-3 rounded-2xl border border-brand-primary/12 bg-surface p-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap gap-2">
          <div className="relative min-w-60 flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-text-main/50"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Tìm theo họ tên hoặc email..."
              className="min-h-11 w-full rounded-lg border border-text-main/20 bg-surface pl-10 pr-3.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary">
            Tìm kiếm
          </Button>
          {rawSearch || activeRole !== 'ALL' || activeStatus !== 'ALL' ? (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                router.replace(pathname, { scroll: false });
              }}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-brand-primary/20 px-3.5 text-xs font-semibold text-brand-primary hover:bg-surface-soft"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Xóa bộ lọc</span>
            </button>
          ) : null}
        </form>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Lọc theo vai trò">
            <span className="mr-1 text-xs font-semibold text-text-main/65">Vai trò:</span>
            {(
              [
                { value: 'ALL', label: 'Tất cả' },
                { value: 'ADMIN', label: 'ADMIN' },
                { value: 'EDITOR', label: 'EDITOR' },
              ] as const
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => updateQueryParams(searchInput, option.value, activeStatus)}
                className={`min-h-11 cursor-pointer rounded-full px-3.5 text-xs font-semibold transition-colors ${
                  activeRole === option.value
                    ? 'bg-brand-primary text-white'
                    : 'border border-brand-primary/15 bg-surface-soft text-text-main hover:bg-brand-primary/10'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Lọc theo trạng thái"
          >
            <span className="mr-1 text-xs font-semibold text-text-main/65">Trạng thái:</span>
            {(
              [
                { value: 'ALL', label: 'Tất cả' },
                { value: 'PENDING_ACTIVATION', label: 'Chờ kích hoạt' },
                { value: 'ACTIVE', label: 'Đang hoạt động' },
                { value: 'LOCKED', label: 'Đã khóa' },
              ] as const
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => updateQueryParams(searchInput, activeRole, option.value)}
                className={`min-h-11 cursor-pointer rounded-full px-3.5 text-xs font-semibold transition-colors ${
                  activeStatus === option.value
                    ? 'bg-brand-secondary text-white'
                    : 'border border-brand-primary/15 bg-surface-soft text-text-main hover:bg-brand-primary/10'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="mt-6">
          <TableSkeleton rows={4} columns={4} />
        </div>
      ) : (
        <div className="mt-6 grid gap-3">
        {users.map((row) => {
          const isSelf = row.id === me.id;
          return (
            <article
              key={row.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-brand-primary/15 bg-surface p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3.5">
                {row.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={row.avatarUrl}
                    alt={row.fullName}
                    className="h-12 w-12 shrink-0 rounded-full object-cover ring-1 ring-brand-primary/15"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-primary/10 text-sm font-bold text-brand-primary">
                    {row.fullName.slice(0, 1).toUpperCase()}
                  </div>
                )}

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-text-main">{row.fullName}</h2>
                    <span className="rounded-full bg-brand-secondary/10 px-2.5 py-0.5 text-xs font-semibold text-brand-secondary">
                      {row.role}
                    </span>
                    {!row.hasPassword ? (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900">
                        Chờ kích hoạt
                      </span>
                    ) : row.isActive ? (
                      <span className="rounded-full bg-brand-primary/10 px-2.5 py-0.5 text-xs font-medium text-brand-primary">
                        Đang hoạt động
                      </span>
                    ) : (
                      <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">
                        Đã khóa
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-text-main/80">
                    {row.email} · <code className="font-mono text-xs">{row.slug}</code>
                  </p>

                  {row.role === 'EDITOR' ? (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {row.permissions.length > 0 ? (
                        row.permissions.map((perm) => (
                          <span
                            key={perm}
                            className="rounded-md bg-surface-soft px-2 py-0.5 text-xs font-medium text-text-main"
                          >
                            {PERMISSION_LABELS[perm]}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-text-main/60">Chưa gán quyền cụ thể</span>
                      )}
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!row.hasPassword ? (
                  <Button
                    variant="outline"
                    onClick={() => void handleResendInvite(row)}
                    disabled={busyId === row.id}
                    className="cursor-pointer gap-1.5"
                  >
                    <Link2 className="h-4 w-4" aria-hidden="true" />
                    <span>Tạo lại link mời</span>
                  </Button>
                ) : null}

                <Button variant="outline" onClick={() => openEditModal(row)} className="gap-1.5">
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  <span>Sửa</span>
                </Button>

                <Button
                  variant="outline"
                  onClick={() => handleToggleActive(row)}
                  disabled={isSelf || busyId === row.id}
                  className="gap-1.5"
                >
                  {row.isActive ? (
                    <>
                      <Lock className="h-4 w-4" aria-hidden="true" />
                      <span>Khóa</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="h-4 w-4" aria-hidden="true" />
                      <span>Mở khóa</span>
                    </>
                  )}
                </Button>
              </div>
            </article>
          );
        })}

        {users.length === 0 ? (
          <p className="rounded-xl bg-surface p-6 text-center text-sm text-text-main/75">
            Không tìm thấy nhân viên nào phù hợp.
          </p>
        ) : null}
        </div>
      )}

      {/* Modal Thêm nhân viên (Cách A) */}
      {createOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-user-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-surface p-6 shadow-lg">
            <div className="flex items-center justify-between">
              <h2 id="create-user-title" className="text-lg font-bold text-brand-primary">
                Thêm nhân viên mới
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Đóng"
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-text-main/70 hover:bg-surface-soft"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="createFullName" className="block text-sm font-medium text-text-main">
                  Họ và tên
                </label>
                <input
                  id="createFullName"
                  type="text"
                  required
                  value={createFullName}
                  onChange={(event) => setCreateFullName(event.target.value)}
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-text-main/25 bg-surface px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="createEmail" className="block text-sm font-medium text-text-main">
                  Email
                </label>
                <input
                  id="createEmail"
                  type="email"
                  required
                  value={createEmail}
                  onChange={(event) => setCreateEmail(event.target.value)}
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-text-main/25 bg-surface px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="createRole" className="block text-sm font-medium text-text-main">
                  Vai trò
                </label>
                <select
                  id="createRole"
                  value={createRole}
                  onChange={(event) => setCreateRole(event.target.value as UserRole)}
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-text-main/25 bg-surface px-3.5 py-2 text-sm"
                >
                  <option value="EDITOR">EDITOR (Biên tập viên)</option>
                  <option value="ADMIN">ADMIN (Toàn quyền)</option>
                </select>
              </div>

              {createRole === 'EDITOR' ? (
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium text-text-main">Phân quyền chi tiết</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {PERMISSIONS.map((perm) => (
                      <label
                        key={perm}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border border-text-main/15 px-3 text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={createPermissions.includes(perm)}
                          onChange={() =>
                            togglePermission(perm, createPermissions, setCreatePermissions)
                          }
                          className="h-4 w-4 accent-brand-primary"
                        />
                        <span>{PERMISSION_LABELS[perm]}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setCreateOpen(false)}>
                  Hủy
                </Button>
                <Button type="submit" disabled={creating} className="gap-2">
                  {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  <span>{creating ? 'Đang tạo...' : 'Tạo & gửi lời mời'}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Hộp thoại Copy link kích hoạt (dev) */}
      {inviteModalUrl ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="invite-link-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-surface p-6 shadow-lg">
            <h2 id="invite-link-title" className="text-lg font-bold text-brand-primary">
              Liên kết kích hoạt (Dev)
            </h2>
            <p className="mt-1.5 text-sm text-text-main/80">
              Mở liên kết này trong tab ẩn danh để nhân viên đặt mật khẩu đầu tiên (hiệu lực 48 giờ):
            </p>
            <input
              type="text"
              readOnly
              value={inviteModalUrl}
              className="mt-3 min-h-11 w-full rounded-lg border border-text-main/20 bg-surface-soft px-3 font-mono text-xs text-text-main"
            />
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setInviteModalUrl(null)}>
                Đóng
              </Button>
              <Button onClick={handleCopyInvite} className="gap-2">
                {copiedInvite ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copiedInvite ? 'Đã copy' : 'Copy link kích hoạt'}</span>
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Modal Sửa nhân viên */}
      {editTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-user-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-surface p-6 shadow-lg">
            <div className="flex items-center justify-between">
              <h2 id="edit-user-title" className="text-lg font-bold text-brand-primary">
                Sửa thông tin nhân viên
              </h2>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                aria-label="Đóng"
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-text-main/70 hover:bg-surface-soft"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="editFullName" className="block text-sm font-medium text-text-main">
                  Họ và tên
                </label>
                <input
                  id="editFullName"
                  type="text"
                  required
                  value={editFullName}
                  onChange={(event) => setEditFullName(event.target.value)}
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-text-main/25 bg-surface px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="editRole" className="block text-sm font-medium text-text-main">
                  Vai trò
                </label>
                <select
                  id="editRole"
                  value={editRole}
                  onChange={(event) => setEditRole(event.target.value as UserRole)}
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-text-main/25 bg-surface px-3.5 py-2 text-sm"
                >
                  <option value="EDITOR">EDITOR (Biên tập viên)</option>
                  <option value="ADMIN">ADMIN (Toàn quyền)</option>
                </select>
              </div>

              {editRole === 'EDITOR' ? (
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium text-text-main">Phân quyền chi tiết</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {PERMISSIONS.map((perm) => (
                      <label
                        key={perm}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border border-text-main/15 px-3 text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={editPermissions.includes(perm)}
                          onChange={() =>
                            togglePermission(perm, editPermissions, setEditPermissions)
                          }
                          className="h-4 w-4 accent-brand-primary"
                        />
                        <span>{PERMISSION_LABELS[perm]}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setEditTarget(null)}>
                  Hủy
                </Button>
                <Button type="submit" disabled={savingEdit} className="gap-2">
                  {savingEdit ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  <span>{savingEdit ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={4} columns={4} />}>
      <UsersPageContent />
    </Suspense>
  );
}
