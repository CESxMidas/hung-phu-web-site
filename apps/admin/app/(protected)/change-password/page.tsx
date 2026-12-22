'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound, Laptop, Loader2, LogOut, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import {
  type ChangePasswordRequest,
  ChangePasswordRequestSchema,
} from '@hungphu/shared';
import { Button } from '@hungphu/ui';
import { PasswordField } from '@/components/auth/PasswordField';
import { PasswordStrengthMeter } from '@/components/auth/PasswordStrengthMeter';
import { ApiError, apiFetch } from '@/lib/api-client';
import { usePageTitle } from '@/lib/use-page-title';

export default function AdminChangePasswordPage() {
  usePageTitle('Đổi mật khẩu');
  const router = useRouter();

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

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-brand-primary">Đổi mật khẩu</h1>
        <p className="mt-1 text-sm text-text-main/75">
          Đặt mật khẩu mới mạnh hơn để bảo vệ tài khoản quản trị của bạn.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Cột trái: Form đổi mật khẩu */}
        <section className="rounded-2xl border border-brand-primary/12 bg-surface p-5 lg:col-span-7 xl:p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 xl:space-y-3.5" noValidate>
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

            <div className="pt-1">
              <Button type="submit" className="w-full gap-2 sm:w-auto" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                <span>{isSubmitting ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}</span>
              </Button>
            </div>
          </form>
        </section>

        {/* Cột phải: Quy tắc & Lưu ý bảo mật */}
        <aside className="overflow-hidden rounded-2xl border border-brand-secondary/20 bg-surface lg:col-span-5">
          <div className="border-b border-brand-secondary/15 bg-brand-secondary/8 px-5 py-4 xl:px-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-primary text-white">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-brand-primary">
                  Quy tắc & Lưu ý bảo mật
                </h2>
                <p className="text-xs text-brand-secondary">
                  Áp dụng ngay sau khi lưu mật khẩu mới
                </p>
              </div>
            </div>
          </div>

          <ul className="divide-y divide-brand-primary/10 px-5 text-sm xl:px-6">
            <li className="flex items-start gap-3 py-3.5">
              <LogOut
                className="mt-0.5 h-4 w-4 shrink-0 text-brand-secondary"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-brand-primary">Tự động đăng xuất thiết bị khác</p>
                <p className="mt-0.5 text-xs leading-relaxed text-text-main/80">
                  Toàn bộ các phiên đăng nhập cũ ở trình duyệt hoặc thiết bị khác sẽ bị vô hiệu hóa
                  ngay lập tức để chặn truy cập trái phép.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3 py-3.5">
              <Laptop
                className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-brand-primary">Giữ nguyên phiên máy hiện tại</p>
                <p className="mt-0.5 text-xs leading-relaxed text-text-main/80">
                  Trình duyệt bạn đang sử dụng được cấp lại phiên mới tự động, không bị ngắt quãng
                  công việc đang làm.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3 py-3.5">
              <KeyRound
                className="mt-0.5 h-4 w-4 shrink-0 text-brand-secondary"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-brand-primary">Không dùng lại mật khẩu cũ</p>
                <p className="mt-0.5 text-xs leading-relaxed text-text-main/80">
                  Mật khẩu mới phải khác mật khẩu hiện tại, tối thiểu 10 ký tự gồm chữ hoa, chữ
                  thường, số và ký tự đặc biệt.
                </p>
              </div>
            </li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
