'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Link2, Loader2, LogOut, Upload } from 'lucide-react';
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
import { AuthSplitLayout } from '@/components/auth/AuthSplitLayout';
import { ApiError, apiFetch } from '@/lib/api-client';
import { uploadSingleImage } from '@/lib/cloudinary-upload';
import { usePageTitle } from '@/lib/use-page-title';

export default function OnboardingPage() {
  usePageTitle('Hoàn thiện hồ sơ');
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [showManualUrl, setShowManualUrl] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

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

    setUploading(true);
    try {
      const uploadedUrl = await uploadSingleImage(file, { folder: 'hungphu/avatars' });
      setValue('avatarUrl', uploadedUrl, { shouldValidate: true });
      toast.success('Tải ảnh đại diện thành công.');
    } catch (error) {
      setShowManualUrl(true);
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

  async function handleLogout(): Promise<void> {
    setLoggingOut(true);
    try {
      await apiFetch<{ message: string }>('/auth/logout', { method: 'POST' });
    } catch {
      // Vẫn chuyển về /login nếu phiên đã hết hạn trước đó
    } finally {
      setLoggingOut(false);
      router.replace('/login');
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
      setShakeKey((prev) => prev + 1);
      if (error instanceof ApiError && error.status === 401) {
        router.replace('/login');
        return;
      }
      toast.error(error instanceof Error ? error.message : 'Lưu hồ sơ thất bại.');
    }
  }

  if (loading) {
    return (
      <main className="flex h-dvh w-full items-center justify-center bg-surface px-4">
        <p className="text-sm text-text-main">Đang tải thông tin hồ sơ...</p>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <AuthSplitLayout
      title="Hoàn thiện hồ sơ nhân viên"
      subtitle="Bổ sung ảnh đại diện, số điện thoại và ngày sinh trước khi bắt đầu làm việc."
      maxWidthClass="max-w-lg"
      shakeKey={shakeKey}
      headerRight={
        <button
          type="button"
          onClick={() => {
            void handleLogout();
          }}
          disabled={loggingOut}
          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-text-main/20 bg-surface px-3 py-2 text-xs font-medium text-text-main transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary disabled:opacity-50"
        >
          {loggingOut ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <LogOut className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{loggingOut ? 'Đang thoát...' : 'Đăng xuất'}</span>
        </button>
      }
    >
      <form
        onSubmit={handleSubmit(
          onSubmit,
          (invalidErrors) => {
            setShakeKey((prev) => prev + 1);
            if (invalidErrors.avatarUrl) {
              setShowManualUrl(true);
            }
          }
        )}
        className="space-y-3.5"
        noValidate
      >
        {/* Hàng 1: Email đăng nhập (cố định) + Họ và tên */}
        <div className="grid grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-text-main">
              Email đăng nhập
              <span className="ml-1 text-xs font-normal text-text-main/55">(Cố định)</span>
            </label>
            <input
              id="email"
              type="email"
              value={user.email}
              readOnly
              title="Email do Quản trị viên cấp, không thể tự thay đổi"
              className="mt-1 min-h-11 w-full rounded-lg border border-text-main/15 bg-surface-soft px-3.5 py-2 text-sm text-text-main/80 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="fullName" className="block text-sm font-medium text-text-main">
              Họ và tên
            </label>
            <input
              id="fullName"
              type="text"
              aria-invalid={errors.fullName ? 'true' : 'false'}
              {...register('fullName')}
              className={`mt-1 min-h-11 w-full rounded-lg border bg-surface px-3.5 py-2 text-sm text-text-main focus:outline-none ${
                errors.fullName
                  ? 'border-red-500 focus:border-red-600'
                  : 'border-text-main/25 focus:border-brand-primary'
              }`}
            />
            {errors.fullName ? (
              <p role="alert" className="mt-1 text-xs font-medium text-red-700">
                {errors.fullName.message}
              </p>
            ) : null}
          </div>
        </div>

        {/* Hàng 2: Ảnh đại diện compact 1 hàng */}
        <div className="space-y-2">
          <span className="block text-sm font-medium text-text-main">Ảnh đại diện</span>
          <div className="flex flex-wrap items-center gap-3">
            {avatarUrlValue ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrlValue}
                alt="Xem trước ảnh đại diện"
                className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-brand-primary/20"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-surface-soft text-base font-bold text-brand-primary ring-1 ring-brand-primary/20">
                {user.fullName.slice(0, 1).toUpperCase()}
              </div>
            )}

            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-brand-primary px-3.5 py-2 text-sm font-medium text-brand-primary transition-colors hover:bg-surface-soft focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-primary">
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{uploading ? 'Đang tải ảnh...' : 'Tải ảnh lên'}</span>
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
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-brand-secondary transition-colors hover:bg-surface-soft hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
            >
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showManualUrl ? 'Ẩn ô nhập URL' : 'Nhập URL thủ công'}</span>
            </button>
          </div>

          {showManualUrl ? (
            <div>
              <label htmlFor="avatarUrl" className="block text-xs text-text-main/70">
                URL ảnh đại diện (dự phòng khi chưa cấu hình Cloudinary)
              </label>
              <input
                id="avatarUrl"
                type="url"
                placeholder="https://..."
                aria-invalid={errors.avatarUrl ? 'true' : 'false'}
                {...register('avatarUrl')}
                className={`mt-1 min-h-11 w-full rounded-lg border bg-surface px-3.5 py-2 text-sm text-text-main focus:outline-none ${
                  errors.avatarUrl
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-text-main/25 focus:border-brand-primary'
                }`}
              />
            </div>
          ) : null}

          {errors.avatarUrl ? (
            <p role="alert" className="text-xs font-medium text-red-700">
              {errors.avatarUrl.message}
            </p>
          ) : null}
        </div>

        {/* Hàng 3: Số điện thoại + Ngày sinh */}
        <div className="grid grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-text-main">
              Số điện thoại
            </label>
            <input
              id="phone"
              type="tel"
              placeholder="09xxxxxxxx"
              aria-invalid={errors.phone ? 'true' : 'false'}
              {...register('phone')}
              className={`mt-1 min-h-11 w-full rounded-lg border bg-surface px-3.5 py-2 text-sm text-text-main focus:outline-none ${
                errors.phone
                  ? 'border-red-500 focus:border-red-600'
                  : 'border-text-main/25 focus:border-brand-primary'
              }`}
            />
            {errors.phone ? (
              <p role="alert" className="mt-1 text-xs font-medium text-red-700">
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
              aria-invalid={errors.dateOfBirth ? 'true' : 'false'}
              {...register('dateOfBirth')}
              className={`mt-1 min-h-11 w-full rounded-lg border bg-surface px-3.5 py-2 text-sm text-text-main focus:outline-none ${
                errors.dateOfBirth
                  ? 'border-red-500 focus:border-red-600'
                  : 'border-text-main/25 focus:border-brand-primary'
              }`}
            />
            {errors.dateOfBirth ? (
              <p role="alert" className="mt-1 text-xs font-medium text-red-700">
                {errors.dateOfBirth.message}
              </p>
            ) : null}
          </div>
        </div>

        {/* Hàng 4: Nút hoàn tất */}
        <Button type="submit" className="w-full gap-2" disabled={isSubmitting || uploading}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          <span>{isSubmitting ? 'Đang lưu hồ sơ...' : 'Hoàn tất & vào hệ thống'}</span>
        </Button>
      </form>
    </AuthSplitLayout>
  );
}
