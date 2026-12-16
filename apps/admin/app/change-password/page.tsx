'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import {
  type AuthUser,
  type ChangePasswordRequest,
  ChangePasswordRequestSchema,
} from '@hungphu/shared';
import { Button } from '@hungphu/ui';
import { AdminShell } from '@/components/AdminShell';
import { PasswordField } from '@/components/auth/PasswordField';
import { PasswordStrengthMeter } from '@/components/auth/PasswordStrengthMeter';
import { ApiError, apiFetch } from '@/lib/api-client';

export default function AdminChangePasswordPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const {
    register,
    control,
    reset,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordRequest>({
    resolver: zodResolver(ChangePasswordRequestSchema),
    mode: 'onTouched',
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const newPasswordValue = useWatch({ control, name: 'newPassword' }) ?? '';

  useEffect(() => {
    let active = true;

    async function loadUser(): Promise<void> {
      try {
        const res = await apiFetch<{ user: AuthUser }>('/auth/me');
        if (active) {
          setUser(res.user);
        }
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

    void loadUser();
    return () => {
      active = false;
    };
  }, [router]);

  async function onSubmit(values: ChangePasswordRequest): Promise<void> {
    try {
      const res = await apiFetch<{ message: string }>('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      toast.success(res.message);
      reset();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        router.replace('/login');
        return;
      }
      toast.error(error instanceof Error ? error.message : 'Đổi mật khẩu thất bại.');
    }
  }

  if (loading) {
    return (
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-12">
        <p className="text-sm text-text-main">Đang tải trang đổi mật khẩu...</p>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <AdminShell user={user}>
      <div className="mx-auto max-w-2xl space-y-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight text-brand-primary">Đổi mật khẩu</h1>
          <p className="mt-1 text-sm text-text-main/75">
            Đặt mật khẩu mới mạnh hơn để bảo vệ tài khoản quản trị của bạn.
          </p>
        </header>

        <div className="flex items-start gap-3 rounded-xl border border-brand-secondary/20 bg-brand-secondary/5 p-4 text-sm text-text-main">
          <ShieldAlert
            className="mt-0.5 h-5 w-5 shrink-0 text-brand-secondary"
            aria-hidden="true"
          />
          <p className="leading-relaxed">
            <strong>Lưu ý bảo mật:</strong> sau khi đổi mật khẩu thành công, toàn bộ các phiên đăng
            nhập cũ ở thiết bị hoặc trình duyệt khác sẽ tự động bị vô hiệu hóa để bảo vệ tài khoản.
          </p>
        </div>

        <section className="rounded-2xl border border-brand-primary/12 bg-surface p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <PasswordField
              label="Mật khẩu hiện tại"
              autoComplete="current-password"
              error={errors.currentPassword?.message}
              {...register('currentPassword')}
            />

            <PasswordField
              label="Mật khẩu mới"
              autoComplete="new-password"
              error={errors.newPassword?.message}
              {...register('newPassword')}
            />

            <PasswordStrengthMeter password={newPasswordValue} />

            <PasswordField
              label="Xác nhận mật khẩu mới"
              autoComplete="new-password"
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />

            <div className="pt-2">
              <Button type="submit" className="gap-2" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                <span>{isSubmitting ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}</span>
              </Button>
            </div>
          </form>
        </section>
      </div>
    </AdminShell>
  );
}
