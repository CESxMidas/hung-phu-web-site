'use client';

import { Loader2, Upload } from 'lucide-react';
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
import { ApiError, apiFetch } from '@/lib/api-client';

interface UploadSignatureResponse {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
}

export default function AdminProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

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
      toast.success('Đã tải ảnh đại diện lên Cloudinary. Bấm Lưu để áp dụng.');
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Không thể tải ảnh. Bạn có thể dán trực tiếp URL ảnh bên dưới.'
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
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-12">
        <p className="text-sm text-text-main">Đang tải hồ sơ cá nhân...</p>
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

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Thông tin tài khoản cố định (read-only) */}
          <section className="rounded-2xl border border-brand-primary/12 bg-surface p-6">
            <h2 className="text-base font-semibold text-brand-primary">Thông tin định danh</h2>
            <dl className="mt-4 space-y-3.5 text-sm">
              <div>
                <dt className="text-xs text-text-main/65">Email đăng nhập</dt>
                <dd className="mt-0.5 font-medium text-text-main">{user.email}</dd>
              </div>
              <div>
                <dt className="text-xs text-text-main/65">Định danh (slug)</dt>
                <dd className="mt-0.5 font-mono text-xs text-brand-secondary">@{user.slug}</dd>
              </div>
              <div>
                <dt className="text-xs text-text-main/65">Vai trò</dt>
                <dd className="mt-0.5 font-semibold text-brand-secondary">
                  {user.role === 'ADMIN' ? 'Quản lý (ADMIN)' : 'Nhân viên (EDITOR)'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-text-main/65">Quyền được cấp</dt>
                <dd className="mt-1.5 flex flex-wrap gap-1.5">
                  {user.role === 'ADMIN' ? (
                    <span className="rounded-md bg-brand-primary/10 px-2.5 py-1 text-xs font-medium text-brand-primary">
                      Toàn quyền hệ thống
                    </span>
                  ) : user.permissions.length > 0 ? (
                    user.permissions.map((perm) => (
                      <span
                        key={perm}
                        className="rounded-md bg-surface-soft px-2.5 py-1 text-xs font-medium text-text-main"
                      >
                        {PERMISSION_LABELS[perm]}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-text-main/60">Chưa gán quyền cụ thể</span>
                  )}
                </dd>
              </div>
            </dl>
          </section>

          {/* Form tự chỉnh sửa hồ sơ */}
          <section className="rounded-2xl border border-brand-primary/12 bg-surface p-6 lg:col-span-2">
            <h2 className="text-base font-semibold text-brand-primary">Chỉnh sửa thông tin</h2>

            <form onSubmit={handleSubmit} className="mt-5 space-y-5" noValidate>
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
                </div>

                <div>
                  <label htmlFor="avatarUrl" className="block text-xs text-text-main/70">
                    Hoặc nhập trực tiếp URL ảnh đại diện (dự phòng khi chưa cấu hình Cloudinary)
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

              <div className="pt-2">
                <Button type="submit" className="gap-2" disabled={saving || uploading}>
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
