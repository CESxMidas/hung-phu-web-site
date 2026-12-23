import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';

const SAMPLE_JWT_SECRET = 'change_me_local_only_minimum_32_characters_long';
const CLOUDFLARE_TURNSTILE_TEST_SECRET = '1x0000000000000000000000000000000AA';

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    DATABASE_URL: z
      .string({ required_error: 'DATABASE_URL is required' })
      .min(1, 'DATABASE_URL must not be empty'),
    CORS_ORIGINS: z
      .string({ required_error: 'CORS_ORIGINS is required' })
      .min(1, 'CORS_ORIGINS must not be empty'),
    JWT_SECRET: z
      .string({ required_error: 'JWT_SECRET is required' })
      .min(32, 'JWT_SECRET must be at least 32 characters'),
    JWT_EXPIRES_IN: z.string().min(1).default('1d'),
    CMS_REVIEW_TIMEOUT_HOURS: z.coerce.number().positive().default(72),
    RESEND_API_KEY: z.string().optional(),
    MAIL_FROM: z.string().min(1).default('Hung Phu CMS <onboarding@resend.dev>'),
    CONTACT_NOTIFY_EMAIL: z.string().email().optional().or(z.literal('')),
    TURNSTILE_SECRET_KEY: z.string().min(1).default(CLOUDFLARE_TURNSTILE_TEST_SECRET),
    ADMIN_APP_URL: z.string().url().default('http://localhost:3001'),
    CLOUDINARY_CLOUD_NAME: z.string().optional(),
    CLOUDINARY_API_KEY: z.string().optional(),
    CLOUDINARY_API_SECRET: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production' && data.JWT_SECRET === SAMPLE_JWT_SECRET) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['JWT_SECRET'],
        message: 'JWT_SECRET must not use the sample placeholder in production',
      });
    }
    if (data.NODE_ENV === 'production' && !data.RESEND_API_KEY?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['RESEND_API_KEY'],
        message: 'RESEND_API_KEY is required in production',
      });
    }
    if (
      data.NODE_ENV === 'production' &&
      data.TURNSTILE_SECRET_KEY === CLOUDFLARE_TURNSTILE_TEST_SECRET
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['TURNSTILE_SECRET_KEY'],
        message: 'TURNSTILE_SECRET_KEY must not use the Cloudflare test key in production',
      });
    }
  });

export type AppEnv = z.infer<typeof EnvSchema>;

function loadLocalEnvFile(): void {
  // Nạp apps/api/.env theo vị trí file build (dist/config -> ../../.env) để chạy đúng từ mọi cwd
  const envPath = resolve(__dirname, '../../.env');
  if (existsSync(envPath)) {
    process.loadEnvFile(envPath);
  }
}

export function validateEnv(rawEnv: NodeJS.ProcessEnv = process.env): AppEnv {
  loadLocalEnvFile();

  const result = EnvSchema.safeParse(rawEnv);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `- ${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${details}`);
  }
  return result.data;
}
