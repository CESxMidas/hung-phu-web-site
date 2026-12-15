'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { type AuthUser, type LoginRequest, LoginRequestSchema } from '@hungphu/shared';
import { Button } from '@hungphu/ui';
import { AuthCard } from '@/components/auth/AuthCard';
import { PasswordField } from '@/components/auth/PasswordField';
import { ApiError, apiFetch } from '@/lib/api-client';

export default function AdminLoginPage() {
  const router = useRouter();
  const [checkingSession, setCheckingSession] = useState(true);
  const [shakeKey, setShakeKey] = useState(0);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginRequest>({
    resolver: zodResolver(LoginRequestSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    let active = true;

    async function checkSession(): Promise<void> {
      try {
        await apiFetch<{ user: AuthUser }>('/auth/me');
        if (active) {
          router.replace('/dashboard');
        }
      } catch {
        if (active) {
          setCheckingSession(false);
        }
      }
    }

    void checkSession();
    return () => {
      active = false;
    };
  }, [router]);

  async function onSubmit(values: LoginRequest): Promise<void> {
    try {
      await apiFetch<{ user: AuthUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      toast.success('Đăng nhập thành công.');
      router.replace('/dashboard');
    } catch (error) {
      setShakeKey((prev) => prev + 1);
      if (error instanceof ApiError) {
        if (error.status === 401) {
          toast.error('Email hoặc mật khẩu không đúng, hoặc tài khoản đã bị khóa.');
        } else if (error.status === 429) {
          toast.error('Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.');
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
        <p className="text-sm text-text-main">Đang kiểm tra phiên đăng nhập...</p>
      </main>
    );
  }

  return (
    <AuthCard
      title="Đăng nhập quản trị"
      subtitle="Dành cho quản trị viên và biên tập viên hệ sinh thái Hưng Phú."
      shakeKey={shakeKey}
    >
      <form
        onSubmit={handleSubmit(onSubmit, () => setShakeKey((prev) => prev + 1))}
        className="space-y-4"
        noValidate
      >
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-text-main">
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
            <p id="email-error" role="alert" className="mt-1.5 text-xs font-medium text-red-700">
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

        <div className="flex items-center justify-end">
          <Link
            href="/forgot-password"
            className="inline-flex min-h-11 items-center text-sm font-medium text-brand-secondary hover:underline"
          >
            Quên mật khẩu?
          </Link>
        </div>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </Button>
      </form>
    </AuthCard>
  );
}
