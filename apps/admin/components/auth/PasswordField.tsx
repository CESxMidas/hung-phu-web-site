'use client';

import { forwardRef, type InputHTMLAttributes, useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export interface PasswordFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  error?: string;
}

export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  function PasswordField({ label, error, id, className = '', ...props }, ref) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorId = `${inputId}-error`;
    const [visible, setVisible] = useState(false);

    return (
      <div>
        <label htmlFor={inputId} className="block text-sm font-medium text-text-main">
          {label}
        </label>
        <div className="relative mt-1.5">
          <input
            ref={ref}
            id={inputId}
            type={visible ? 'text' : 'password'}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={error ? errorId : undefined}
            className={`min-h-11 w-full rounded-lg border bg-surface py-2 pl-3.5 pr-12 text-sm text-text-main focus:outline-none ${
              error
                ? 'border-red-500 focus:border-red-600'
                : 'border-text-main/25 focus:border-brand-primary'
            } ${className}`.trim()}
            {...props}
          />
          <button
            type="button"
            onClick={() => setVisible((prev) => !prev)}
            aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            className="absolute right-0 top-0 inline-flex h-11 w-11 items-center justify-center rounded-r-lg text-text-main/70 hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        </div>
        {error ? (
          <p id={errorId} role="alert" className="mt-1.5 text-xs font-medium text-red-700">
            {error}
          </p>
        ) : null}
      </div>
    );
  }
);
