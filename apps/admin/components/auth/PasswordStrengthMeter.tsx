'use client';

import { Check, Circle } from 'lucide-react';

interface PasswordStrengthMeterProps {
  password: string;
}

const CHECKS = [
  { label: 'Ít nhất 10 ký tự', test: (v: string) => v.length >= 10 },
  { label: 'Có chữ hoa (A-Z)', test: (v: string) => /[A-Z]/.test(v) },
  { label: 'Có chữ thường (a-z)', test: (v: string) => /[a-z]/.test(v) },
  { label: 'Có số & ký tự đặc biệt', test: (v: string) => /[0-9]/.test(v) && /[^A-Za-z0-9]/.test(v) },
];

const LEVEL_STYLES = [
  { label: 'Rất yếu', barClass: 'bg-red-600' },
  { label: 'Yếu', barClass: 'bg-orange-600' },
  { label: 'Trung bình', barClass: 'bg-amber-600' },
  { label: 'Mạnh', barClass: 'bg-brand-primary' },
];

export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  const passedCount = CHECKS.filter((item) => item.test(password)).length;
  const level = password.length === 0 ? null : LEVEL_STYLES[Math.max(0, passedCount - 1)];

  return (
    <div className="space-y-1.5 rounded-lg border border-text-main/15 bg-surface-soft p-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-text-main">Độ mạnh mật khẩu</span>
        {level ? <span className="font-semibold text-text-main">{level.label}</span> : null}
      </div>

      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className={`h-1.5 rounded-full transition-colors ${
              idx < passedCount && level ? level.barClass : 'bg-text-main/15'
            }`}
          />
        ))}
      </div>

      <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-text-main/85">
        {CHECKS.map((item) => {
          const ok = item.test(password);
          return (
            <li key={item.label} className="flex items-center gap-1.5">
              {ok ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-brand-primary" aria-hidden="true" />
              ) : (
                <Circle className="h-3.5 w-3.5 shrink-0 text-text-main/40" aria-hidden="true" />
              )}
              <span className={ok ? 'font-medium text-brand-primary' : ''}>{item.label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
