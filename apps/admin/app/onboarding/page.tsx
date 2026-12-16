'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type ChangeEvent, useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import {
  type AuthUser,
  type CompleteProfileRequest,
  CompleteProfileRequestSchema,
} from '@hungphu/shared';
import { Button } from '@hungphu/ui';
import { ApiError, apiFetch } from '@/lib/api-client';

interface UploadSignatureResponse {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
}

export default function OnboardingPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CompleteProfileRequest>({
    resolver: zodResolver(CompleteProfileRequestSchema),
    mode: 'onTouched',
    defaultValues: {
      fullName: '',
      avatarUrl: '',
      phone: '',
      dateOfBirth: '',
    },
  });

  const avatarUrlValue = useWatch({ control, name: 'avatarUrl' }) ?? '';

  useEffect(() => {
    let active = true;

    async function loadMe(): Promise<void> {
      try {
        const res = await apiFetch<{ user: AuthUser }>('/auth/me');
        if (!active) {
          return;
        }
        if (res.user.role === 'ADMIN' || res.user.profileCompleted) {
          router.replace('/dashboard');
          return;
        }
        setUser(res.user);
        setValue('fullName', res.user.fullName);
        setValue('avatarUrl', res.user.avatarUrl ?? '');
        setValue('phone', res.user.phone ?? '');
        setValue('dateOfBirth', res.user.dateOfBirth ?? '');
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
  }, [router, setValue]);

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

      setValue('avatarUrl', uploaded.secure_url, { shouldValidate: true });
      toast.success('Tải ảnh đại diện thành công.');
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

  async function onSubmit(values: CompleteProfileRequest): Promise<void> {
    try {
      await apiFetch<{ user: AuthUser }>('/auth/complete-profile', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      toast.success('Đã hoàn thiện hồ sơ nhân viên.');
      router.replace('/dashboard');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Lưu hồ sơ thất bại.');
    }
  }

  if (loading) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-4 py-12">
        <p className="text-sm text-text-main">Đang tải thông tin hồ sơ...</p>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-10">
      <div className="rounded-2xl border border-brand-primary/15 bg-surface p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-brand-primary">Hoàn thiện hồ sơ nhân viên</h1>
        <p className="mt-1.5 text-sm text-text-main/80">
          Vui lòng bổ sung ảnh đại diện, số điện thoại và ngày sinh trước khi bắt đầu làm việc.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5" noValidate>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-text-main">
              Email đăng nhập
            </label>
            <input
              id="email"
              type="email"
              value={user.email}
              readOnly
              className="mt-1.5 min-h-11 w-full rounded-lg border border-text-main/15 bg-surface-soft px-3.5 py-2 text-sm text-text-main/80"
            />
          </div>

          <div>
            <label htmlFor="fullName" className="block text-sm font-medium text-text-main">
              Họ và tên
            </label>
            <input
              id="fullName"
              type="text"
              {...register('fullName')}
              className="mt-1.5 min-h-11 w-full rounded-lg border border-text-main/25 bg-surface px-3.5 py-2 text-sm text-text-main focus:border-brand-primary focus:outline-none"
            />
            {errors.fullName ? (
              <p role="alert" className="mt-1.5 text-xs font-medium text-red-700">
                {errors.fullName.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-3">
            <span className="block text-sm font-medium text-text-main">Ảnh đại diện</span>
            <div className="flex flex-wrap items-center gap-4">
              {avatarUrlValue ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrlValue}
                  alt="Xem trước ảnh đại diện"
                  className="h-16 w-16 rounded-full object-cover ring-2 ring-brand-primary/20"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-surface-soft text-sm font-bold text-brand-primary ring-1 ring-brand-primary/20">
                  {user.fullName.slice(0, 1).toUpperCase()}
                </div>
              )}

              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-brand-primary px-4 py-2 text-sm font-medium text-brand-primary hover:bg-surface-soft">
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{uploading ? 'Đang tải ảnh...' : 'Tải ảnh lên Cloudinary'}</span>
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
              <label htmlFor="avatarUrl" className="block text-xs text-text-main/75">
                Hoặc dán trực tiếp URL ảnh đại diện (dự phòng khi chưa cấu hình Cloudinary)
              </label>
              <input
                id="avatarUrl"
                type="url"
                placeholder="https://..."
                {...register('avatarUrl')}
                className="mt-1 min-h-11 w-full rounded-lg border border-text-main/25 bg-surface px-3.5 py-2 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
              {errors.avatarUrl ? (
                <p role="alert" className="mt-1.5 text-xs font-medium text-red-700">
                  {errors.avatarUrl.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-text-main">
                Số điện thoại
              </label>
              <input
                id="phone"
                type="tel"
                placeholder="09xxxxxxxx"
                {...register('phone')}
                className="mt-1.5 min-h-11 w-full rounded-lg border border-text-main/25 bg-surface px-3.5 py-2 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
              {errors.phone ? (
                <p role="alert" className="mt-1.5 text-xs font-medium text-red-700">
                  {errors.phone.message}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="dateOfBirth" className="block text-sm font-medium text-text-main">
                Ngày sinh
              </label>
              <input
                id="dateOfBirth"
                type="date"
                {...register('dateOfBirth')}
                className="mt-1.5 min-h-11 w-full rounded-lg border border-text-main/25 bg-surface px-3.5 py-2 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
              {errors.dateOfBirth ? (
                <p role="alert" className="mt-1.5 text-xs font-medium text-red-700">
                  {errors.dateOfBirth.message}
                </p>
              ) : null}
            </div>
          </div>

          <Button type="submit" className="w-full gap-2" disabled={isSubmitting || uploading}>
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            <span>{isSubmitting ? 'Đang lưu hồ sơ...' : 'Hoàn tất & vào hệ thống'}</span>
          </Button>
        </form>
      </div>
    </main>
  );
}
