import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'prisma/config';

// Nạp apps/api/.env nếu tồn tại; bỏ qua êm trên CI hoặc máy chủ dùng biến môi trường hệ thống
const envPath = resolve(import.meta.dirname, '.env');
if (existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'node prisma/seed.mts',
  },
  datasource: {
    // Cho phép `prisma generate` chạy trên CI khi chưa có DATABASE_URL
    url: process.env.DATABASE_URL ?? '',
  },
});
