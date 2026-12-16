'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { type ForgotPasswordRequest, ForgotPasswordRequestSchema } from '@hungphu/shared';
import { Button } from '@hungphu/ui';
import { AuthSplitLayout } from '@/components/auth/AuthSplitLayout';
import { ApiError, apiFetch } from '@/lib/api-client';

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordRequest>({
    resolver: zodResolver(ForgotPasswordRequestSchema),
    mode: 'onTouched',
    defaultValues: { email: '' },
  });

  async function onSubmit(values: ForgotPasswordRequest): Promise<void> {
    try {
      const result = await apiFetch<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      toast.success(result.message);
      setSubmitted(true);
    } catch (error) {
      setShakeKey((prev) => prev + 1);
      if (error instanceof ApiError && error.status === 429) {
        toast.error('Bạn gửi yêu cầu quá nhanh. Vui lòng thử lại sau 15 phút.');
      } else {
        toast.error(error instanceof Error ? error.message : 'Không thể gửi yêu cầu.');
      }
    }
  }

  return (
    <AuthSplitLayout
      title="Khôi phục mật khẩu"
      subtitle="Nhập email tài khoản quản trị để nhận liên kết đặt lại mật khẩu (hiệu lực 15 phút)."
      shakeKey={shakeKey}
    >
      {submitted ? (
        <div className="space-y-5">
          <div
            role="status"
            className="rounded-lg border border-brand-primary/25 bg-brand-primary/10 p-4 text-sm leading-relaxed text-brand-primary"
          >
            Nếu email tồn tại và đang hoạt động, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu. Vui
            lòng kiểm tra hộp thư (hoặc console server khi chạy local).
          </div>
          <Link
            href="/login"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-medium text-surface hover:opacity-90"
          >
            Quay về đăng nhập
          </Link>
        </div>
      ) : (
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
              aria-describedby={errors.email ? 'forgot-email-error' : undefined}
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
                id="forgot-email-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-red-700"
              >
                {errors.email.message}
              </p>
            ) : null}
          </div>

          <Button type="submit" className="w-full gap-2" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            <span>{isSubmitting ? 'Đang gửi...' : 'Gửi liên kết đặt lại'}</span>
          </Button>

          <div className="text-center">
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center text-sm font-medium text-brand-secondary hover:underline"
            >
              Quay về đăng nhập
            </Link>
          </div>
        </form>
      )}
    </AuthSplitLayout>
  );
}
