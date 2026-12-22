'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import {
  type AuthUser,
  type LoginRequest,
  LoginRequestSchema,
} from '@hungphu/shared';
import { Button } from '@hungphu/ui';
import { AuthSplitLayout } from '@/components/auth/AuthSplitLayout';
import { PasswordField } from '@/components/auth/PasswordField';
import { ApiError, apiFetch } from '@/lib/api-client';
import { usePageTitle } from '@/lib/use-page-title';

const REMEMBERED_EMAIL_KEY = 'hp_admin_remembered_email';

function AdminLoginForm() {
  usePageTitle('Đăng nhập');
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawEmailParam = searchParams.get('email')?.trim() ?? '';
  const hasValidQueryEmail = LoginRequestSchema.shape.email.safeParse(rawEmailParam).success;
  const isActivatedNotice = searchParams.get('activated') === '1';
  const [checkingSession, setCheckingSession] = useState(true);
  const [rememberEmail, setRememberEmail] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const {
    register,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginRequest>({
    resolver: zodResolver(LoginRequestSchema),
    mode: 'onTouched',
    defaultValues: { email: hasValidQueryEmail ? rawEmailParam : '', password: '' },
  });

  useEffect(() => {
    let active = true;

    async function checkSession(): Promise<void> {
      try {
        const res = await apiFetch<{ user: AuthUser }>('/auth/me');
        if (active) {
          const target =
            res.user.role === 'EDITOR' && !res.user.profileCompleted ? '/onboarding' : '/dashboard';
          router.replace(target);
        }
      } catch {
        if (!active) {
          return;
        }
        if (hasValidQueryEmail) {
          setValue('email', rawEmailParam);
          setRememberEmail(false);
        } else {
          try {
            const savedEmail = window.localStorage.getItem(REMEMBERED_EMAIL_KEY);
            if (savedEmail) {
              setValue('email', savedEmail);
              setRememberEmail(true);
            }
          } catch {
            // Bỏ qua nếu trình duyệt chặn localStorage
          }
        }
        setCheckingSession(false);
      }
    }

    void checkSession();
    return () => {
      active = false;
    };
  }, [hasValidQueryEmail, rawEmailParam, router, setValue]);

  async function onSubmit(values: LoginRequest): Promise<void> {
    try {
      const res = await apiFetch<{ user: AuthUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
      });

      // Chỉ lưu email để tiện đăng nhập lại, tuyệt đối không lưu token hay mật khẩu
      try {
        if (rememberEmail) {
          window.localStorage.setItem(
            REMEMBERED_EMAIL_KEY,
            values.email.trim()
          );
        } else {
          window.localStorage.removeItem(REMEMBERED_EMAIL_KEY);
        }
      } catch {
        // Bỏ qua nếu localStorage không khả dụng
      }

      toast.success('Đăng nhập thành công.');
      const target =
        res.user.role === 'EDITOR' && !res.user.profileCompleted ? '/onboarding' : '/dashboard';
      router.replace(target);
    } catch (error) {
      setShakeKey((prev) => prev + 1);
      if (error instanceof ApiError) {
        if (error.status === 401) {
          toast.error(
            'Email hoặc mật khẩu không đúng, hoặc tài khoản đã bị khóa.'
          );
        } else if (error.status === 429) {
          toast.error(
            'Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.'
          );
        } else {
          toast.error(error.message);
        }
      } else {
        toast.error('Không thể kết nối máy chủ API.');
      }
    }
  }

  if (checkingSession) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 items-center justify-center px-4 py-12">
        <p className="text-sm text-text-main">
          Đang kiểm tra phiên đăng nhập...
        </p>
      </main>
    );
  }

  return (
    <AuthSplitLayout
      title="Đăng nhập hệ thống quản trị"
      subtitle="Đăng nhập để quản lý nội dung hệ sinh thái Hưng Phú."
      shakeKey={shakeKey}
      footer={
        <p>
          Chưa có tài khoản? Vui lòng liên hệ{' '}
          <strong className="font-semibold text-text-main">
            Quản trị viên (Admin)
          </strong>{' '}
          để được cấp quyền truy cập.
        </p>
      }
    >
      <form
        onSubmit={handleSubmit(onSubmit, () => setShakeKey((prev) => prev + 1))}
        className="space-y-4"
        noValidate
      >
        {isActivatedNotice ? (
          <div
            role="status"
            className="rounded-lg border border-brand-primary/25 bg-brand-primary/8 px-3.5 py-2.5 text-sm font-medium text-brand-primary"
          >
            Tài khoản đã được kích hoạt. Vui lòng đăng nhập để bắt đầu.
          </div>
        ) : null}
        <div>
          <label
            htmlFor="email"
            className="block text-sm font-medium text-text-main"
          >
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={errors.email ? 'true' : 'false'}
            aria-describedby={errors.email ? 'email-error' : undefined}
            {...register('email')}
            className={`mt-1.5 min-h-11 w-full rounded-lg border bg-surface px-3.5 py-2 text-sm text-text-main focus:outline-none ${
              errors.email
                ? 'border-red-500 focus:border-red-600'
                : 'border-text-main/25 focus:border-brand-primary'
            }`}
            placeholder="admin@hungphu.vn"
          />
          {errors.email ? (
            <p
              id="email-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-red-700"
            >
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <PasswordField
          label="Mật khẩu"
          autoComplete="current-password"
          placeholder="Tối thiểu 10 ký tự"
          error={errors.password?.message}
          {...register('password')}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-text-main">
            <input
              type="checkbox"
              checked={rememberEmail}
              onChange={(event) => setRememberEmail(event.target.checked)}
              className="h-4 w-4 rounded accent-brand-primary"
            />
            <span>Ghi nhớ email</span>
          </label>

          <Link
            href="/forgot-password"
            className="inline-flex min-h-11 items-center text-sm font-medium text-brand-secondary hover:underline"
          >
            Quên mật khẩu?
          </Link>
        </div>

        <Button type="submit" className="w-full gap-2" disabled={isSubmitting}>
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : null}
          <span>{isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
        </Button>
      </form>
    </AuthSplitLayout>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-md flex-1 items-center justify-center px-4 py-12">
          <p className="text-sm text-text-main">
            Đang kiểm tra phiên đăng nhập...
          </p>
        </main>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
