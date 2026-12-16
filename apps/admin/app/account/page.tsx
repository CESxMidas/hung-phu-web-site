'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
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

export default function AdminAccountPage() {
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
        <p className="text-sm text-text-main">Đang tải thông tin tài khoản...</p>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <AdminShell user={user}>
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-brand-primary/15 bg-surface p-6 shadow-sm">
          <h1 className="text-xl font-bold text-brand-primary">Thông tin tài khoản</h1>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-text-main/70">Họ tên</dt>
              <dd className="font-semibold text-text-main">{user.fullName}</dd>
            </div>
            <div>
              <dt className="text-text-main/70">Email</dt>
              <dd className="font-medium text-text-main">{user.email}</dd>
            </div>
            <div>
              <dt className="text-text-main/70">Vai trò</dt>
              <dd className="font-semibold text-brand-secondary">{user.role}</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-brand-primary/15 bg-surface p-6 shadow-sm lg:col-span-2">
          <h2 className="text-xl font-bold text-brand-primary">Đổi mật khẩu</h2>
          <p className="mt-1 text-sm text-text-main/80">
            Mật khẩu mới phải khác mật khẩu hiện tại và đạt đủ 4 tiêu chí bảo mật.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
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
                <span>{isSubmitting ? 'Đang lưu...' : 'Đổi mật khẩu'}</span>
              </Button>
            </div>
          </form>
        </section>
      </div>
    </AdminShell>
  );
}
