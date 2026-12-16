'use client';

import {
  Calendar,
  KeyRound,
  Link2,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ChangeEvent, type FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  type AuthUser,
  PERMISSION_LABELS,
  UpdateProfileRequestSchema,
} from '@hungphu/shared';
import { Button } from '@hungphu/ui';
import { AdminShell } from '@/components/AdminShell';
import { FormSkeleton } from '@/components/ui/Skeletons';
import { ApiError, apiFetch } from '@/lib/api-client';
import { usePageTitle } from '@/lib/use-page-title';

interface UploadSignatureResponse {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
}

export default function AdminProfilePage() {
  usePageTitle('Hồ sơ cá nhân');
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showManualUrl, setShowManualUrl] = useState(false);

  const [fullName, setFullName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');

  useEffect(() => {
    let active = true;

    async function loadMe(): Promise<void> {
      try {
        const res = await apiFetch<{ user: AuthUser }>('/auth/me');
        if (!active) {
          return;
        }
        setUser(res.user);
        setFullName(res.user.fullName);
        setAvatarUrl(res.user.avatarUrl ?? '');
        setPhone(res.user.phone ?? '');
        setDateOfBirth(res.user.dateOfBirth ?? '');
      } catch (error) {
        if (active && error instanceof ApiError && error.status === 401) {
          router.replace('/login');
          return;
        }
        if (active) {
          router.replace('/login');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadMe();
    return () => {
      active = false;
    };
  }, [router]);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    if (!file.type.startsWith('image/')) {
      toast.error('Vui lòng chọn tệp hình ảnh hợp lệ.');
      return;
    }

    setUploading(true);
    try {
      const sig = await apiFetch<UploadSignatureResponse>('/media/upload-signature', {
        method: 'POST',
      });

      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', sig.apiKey);
      formData.append('timestamp', String(sig.timestamp));
      formData.append('signature', sig.signature);
      formData.append('folder', sig.folder);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
        {
          method: 'POST',
          body: formData,
        }
      );

      if (!uploadRes.ok) {
        throw new Error('Tải ảnh lên Cloudinary thất bại.');
      }

      const uploaded = (await uploadRes.json()) as { secure_url?: string };
      if (!uploaded.secure_url) {
        throw new Error('Cloudinary không trả về URL ảnh.');
      }

      setAvatarUrl(uploaded.secure_url);
      toast.success('Đã tải ảnh đại diện lên Cloudinary. Bấm Lưu thay đổi để áp dụng.');
    } catch (error) {
      setShowManualUrl(true);
      toast.error(
        error instanceof Error
          ? error.message
          : 'Không thể tải ảnh. Bạn có thể dán URL ảnh thủ công bên dưới.'
      );
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    const payload = {
      fullName: fullName.trim(),
      avatarUrl: avatarUrl.trim() === '' ? null : avatarUrl.trim(),
      phone: phone.trim() === '' ? null : phone.trim(),
      dateOfBirth: dateOfBirth.trim() === '' ? null : dateOfBirth.trim(),
    };

    const parsed = UpdateProfileRequestSchema.safeParse(payload);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Thông tin hồ sơ chưa hợp lệ.');
      return;
    }

    setSaving(true);
    try {
      const res = await apiFetch<{ user: AuthUser }>('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(parsed.data),
      });
      setUser(res.user);
      setFullName(res.user.fullName);
      setAvatarUrl(res.user.avatarUrl ?? '');
      setPhone(res.user.phone ?? '');
      setDateOfBirth(res.user.dateOfBirth ?? '');
      toast.success('Đã cập nhật hồ sơ cá nhân.');
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        router.replace('/login');
        return;
      }
      toast.error(error instanceof Error ? error.message : 'Cập nhật hồ sơ thất bại.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 p-4 sm:p-6 lg:p-8">
        <FormSkeleton fields={5} />
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <AdminShell user={user}>
      <div className="space-y-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight text-brand-primary">Hồ sơ cá nhân</h1>
          <p className="mt-1 text-sm text-text-main/75">
            Cập nhật họ tên, ảnh đại diện, số điện thoại và ngày sinh của bạn.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-12 lg:items-stretch">
          {/* Thẻ trái: Profile Summary Card 3 tầng */}
          <aside className="flex flex-col overflow-hidden rounded-2xl border border-brand-primary/12 bg-surface lg:col-span-5 xl:col-span-4">
            {/* Tầng 1: Header dải màu thương hiệu */}
            <div className="bg-gradient-to-r from-brand-primary/10 via-surface-soft to-brand-accent/15 p-6">
              <div className="flex items-center gap-4">
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    className="h-[72px] w-[72px] shrink-0 rounded-full object-cover ring-2 ring-surface"
                  />
                ) : (
                  <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full bg-brand-primary text-2xl font-bold text-white ring-2 ring-surface">
                    {user.fullName.slice(0, 1).toUpperCase()}
                  </div>
                )}

                <div className="min-w-0">
                  <h2 className="truncate text-lg font-bold text-brand-primary">{user.fullName}</h2>
                  <p className="truncate font-mono text-xs text-brand-secondary">@{user.slug}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex rounded-full bg-brand-accent/30 px-2.5 py-0.5 text-xs font-semibold text-brand-primary">
                      {user.role === 'ADMIN' ? 'Quản lý' : 'Nhân viên'}
                    </span>
                    <span className="inline-flex rounded-full bg-brand-primary/10 px-2.5 py-0.5 text-xs font-medium text-brand-primary">
                      {user.isActive ? 'Đang hoạt động' : 'Đã khóa'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Tầng 2: Danh sách thông tin có icon */}
            <dl className="flex-1 divide-y divide-brand-primary/10 px-6 text-sm">
              <div className="flex items-start gap-3 py-3.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs text-text-main/60">Email đăng nhập</dt>
                  <dd className="mt-0.5 break-all font-medium text-text-main">{user.email}</dd>
                </div>
              </div>

              <div className="flex items-start gap-3 py-3.5">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-xs text-text-main/60">Quyền được cấp</dt>
                  <dd className="mt-1.5 flex flex-wrap gap-1.5">
                    {user.role === 'ADMIN' ? (
                      <span className="rounded-md bg-brand-primary/10 px-2.5 py-0.5 text-xs font-medium text-brand-primary">
                        Toàn quyền hệ thống
                      </span>
                    ) : user.permissions.length > 0 ? (
                      user.permissions.map((perm) => (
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
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3 py-3.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs text-text-main/60">Số điện thoại</dt>
                  <dd className="mt-0.5 font-medium text-text-main">
                    {user.phone || <span className="text-text-main/50">Chưa cập nhật</span>}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3 py-3.5">
                <Calendar
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-xs text-text-main/60">Ngày sinh</dt>
                  <dd className="mt-0.5 font-medium text-text-main">
                    {user.dateOfBirth || <span className="text-text-main/50">Chưa cập nhật</span>}
                  </dd>
                </div>
              </div>
            </dl>

            {/* Tầng 3: Footer bảo mật tài khoản */}
            <div className="border-t border-brand-primary/10 bg-surface-soft/50 px-6 py-4">
              <p className="text-xs font-semibold text-text-main">Bảo mật tài khoản</p>
              <p className="mt-1 text-xs leading-relaxed text-text-main/70">
                Đổi mật khẩu định kỳ sẽ tự động đăng xuất các phiên cũ trên thiết bị khác.
              </p>
              <Link
                href="/change-password"
                className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-brand-primary/25 bg-surface px-4 py-2 text-sm font-medium text-brand-primary transition-colors hover:bg-brand-primary/5"
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                <span>Đổi mật khẩu</span>
              </Link>
            </div>
          </aside>

          {/* Thẻ phải: Form chỉnh sửa thông tin gọn sạch */}
          <section className="flex flex-col rounded-2xl border border-brand-primary/12 bg-surface p-6 lg:col-span-7 xl:col-span-8">
            <h2 className="text-base font-semibold text-brand-primary">Chỉnh sửa thông tin</h2>

            <form
              onSubmit={handleSubmit}
              className="mt-5 flex flex-1 flex-col justify-between gap-5"
              noValidate
            >
              <div className="space-y-5">
              <div className="space-y-3">
                <span className="block text-sm font-medium text-text-main">Ảnh đại diện</span>
                <div className="flex flex-wrap items-center gap-4">
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarUrl}
                      alt={user.fullName}
                      className="h-16 w-16 rounded-full object-cover ring-2 ring-brand-primary/20"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-primary text-lg font-bold text-white">
                      {user.fullName.slice(0, 1).toUpperCase()}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-brand-primary px-4 py-2 text-sm font-medium text-brand-primary transition-colors hover:bg-surface-soft">
                      {uploading ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Upload className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>{uploading ? 'Đang tải ảnh...' : 'Chọn ảnh tải lên'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        disabled={uploading}
                        className="sr-only"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => setShowManualUrl((prev) => !prev)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-brand-secondary hover:bg-surface-soft hover:underline"
                    >
                      <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{showManualUrl ? 'Ẩn ô nhập URL' : 'Nhập URL ảnh thủ công'}</span>
                    </button>
                  </div>
                </div>

                {showManualUrl ? (
                  <div>
                    <label htmlFor="avatarUrl" className="block text-xs text-text-main/70">
                      URL ảnh đại diện (dự phòng khi chưa cấu hình Cloudinary)
                    </label>
                    <input
                      id="avatarUrl"
                      type="url"
                      value={avatarUrl}
                      onChange={(event) => setAvatarUrl(event.target.value)}
                      placeholder="https://..."
                      className="mt-1 min-h-11 w-full rounded-lg border border-text-main/25 bg-surface px-3.5 py-2 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                    />
                  </div>
                ) : null}
              </div>

              <div>
                <label htmlFor="fullName" className="block text-sm font-medium text-text-main">
                  Họ và tên
                </label>
                <input
                  id="fullName"
                  type="text"
                  required
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-text-main/25 bg-surface px-3.5 py-2 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-text-main">
                    Số điện thoại
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="09xxxxxxxx"
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-text-main/25 bg-surface px-3.5 py-2 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="dateOfBirth" className="block text-sm font-medium text-text-main">
                    Ngày sinh
                  </label>
                  <input
                    id="dateOfBirth"
                    type="date"
                    value={dateOfBirth}
                    onChange={(event) => setDateOfBirth(event.target.value)}
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-text-main/25 bg-surface px-3.5 py-2 text-sm text-text-main focus:border-brand-primary focus:outline-none"
                  />
                </div>
              </div>
              </div>

              <div className="border-t border-brand-primary/10 pt-4">
                <Button type="submit" className="w-full gap-2 sm:w-auto" disabled={saving || uploading}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                  <span>{saving ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
                </Button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
