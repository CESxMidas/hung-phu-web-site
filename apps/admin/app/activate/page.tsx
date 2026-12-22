'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { type ActivateAccountRequest, ActivateAccountRequestSchema } from '@hungphu/shared';
import { Button } from '@hungphu/ui';
import { AuthSplitLayout } from '@/components/auth/AuthSplitLayout';
import { PasswordField } from '@/components/auth/PasswordField';
import { PasswordStrengthMeter } from '@/components/auth/PasswordStrengthMeter';
import { apiFetch } from '@/lib/api-client';
import { usePageTitle } from '@/lib/use-page-title';

const REMEMBERED_EMAIL_KEY = 'hp_admin_remembered_email';

function ActivateAccountForm() {
  usePageTitle('Kích hoạt tài khoản');
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [shakeKey, setShakeKey] = useState(0);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ActivateAccountRequest>({
    resolver: zodResolver(ActivateAccountRequestSchema),
    mode: 'onTouched',
    defaultValues: {
      token,
      password: '',
      confirmPassword: '',
    },
  });

  const passwordValue = useWatch({ control, name: 'password' }) ?? '';

  async function onSubmit(values: ActivateAccountRequest): Promise<void> {
    try {
      const res = await apiFetch<{ message: string; email: string }>('/auth/activate', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      try {
        window.localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      } catch {
        // Bỏ qua nếu localStorage không khả dụng
      }
      toast.success(res.message);
      router.replace(`/login?email=${encodeURIComponent(res.email)}&activated=1`);
    } catch (error) {
      setShakeKey((prev) => prev + 1);
      toast.error(error instanceof Error ? error.message : 'Kích hoạt tài khoản thất bại.');
    }
  }

  if (!token) {
    return (
      <AuthSplitLayout title="Liên kết kích hoạt không hợp lệ" shakeKey={shakeKey}>
        <div className="space-y-4">
          <p className="text-sm text-red-700">
            Thiếu mã kích hoạt tài khoản. Vui lòng liên hệ Quản trị viên để gửi lại liên kết mời.
          </p>
          <Link
            href="/login"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-medium text-surface hover:opacity-90"
          >
            Quay về đăng nhập
          </Link>
        </div>
      </AuthSplitLayout>
    );
  }

  return (
    <AuthSplitLayout
      title="Kích hoạt tài khoản"
      subtitle="Đặt mật khẩu đầu tiên của bạn để kích hoạt tài khoản quản trị Hưng Phú CMS."
      shakeKey={shakeKey}
    >
      <form
        onSubmit={handleSubmit(onSubmit, () => setShakeKey((prev) => prev + 1))}
        className="space-y-4"
        noValidate
      >
        <input type="hidden" {...register('token')} />

        <PasswordField
          label="Mật khẩu mới"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register('password')}
        />

        <PasswordStrengthMeter password={passwordValue} />

        <PasswordField
          label="Xác nhận mật khẩu"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <Button type="submit" className="w-full gap-2" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          <span>{isSubmitting ? 'Đang kích hoạt...' : 'Kích hoạt tài khoản'}</span>
        </Button>
      </form>
    </AuthSplitLayout>
  );
}

export default function ActivateAccountPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-md flex-1 items-center justify-center px-4 py-12">
          <p className="text-sm text-text-main">Đang tải biểu mẫu kích hoạt...</p>
        </main>
      }
    >
      <ActivateAccountForm />
    </Suspense>
  );
}
