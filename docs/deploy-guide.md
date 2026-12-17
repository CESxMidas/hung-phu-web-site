# Hướng dẫn triển khai & vận hành (Hung Phu Website)

Tài liệu áp dụng cho monorepo `hungphu-website` (`apps/web`, `apps/admin`, `apps/api`, `PostgreSQL 16`).

---

## 1. Kiến trúc triển khai

| Thành phần | Nền tảng khuyến nghị | Cổng mặc định | Ghi chú |
| --- | --- | --- | --- |
| `apps/web` (Công khai) | Vercel | `3000` | Next.js App Router, SEO SSR/Dynamic |
| `apps/admin` (Quản trị CMS) | VPS / Docker + Nginx | `3001` | Desktop/Laptop only (`>= 1024px`) |
| `apps/api` (Backend NestJS) | VPS / Docker + Nginx | `4000` | REST + Swagger `/docs` + SSE `/events/content` |
| `PostgreSQL 16` | Managed DB hoặc Docker trên VPS | `5432` (prod) / `5433` (local) | Volume bền vững + backup 02:00 hằng ngày |

> **Quy tắc tên miền cookie (`httpOnly` `sameSite: 'lax'`):**  
> `apps/admin` và `apps/api` **phải nằm trên cùng tên miền gốc** (ví dụ `admin.hungphu.vn` gọi `api.hungphu.vn`, hoặc cùng domain qua Nginx route) và chạy qua HTTPS để cookie `hp_access_token` và kiểm tra `OriginCheckGuard` hoạt động ổn định.

---

## 2. Triển khai `apps/web` lên Vercel

1. Trong Vercel Project Settings → **Build and Deployment**:
   - **Framework Preset:** `Next.js`
   - **Root Directory:** `apps/web`
   - Bật **Include source files outside of the Root Directory in the Build Step** (vì `apps/web` phụ thuộc `packages/shared`, `packages/ui`, `packages/config`, `packages/assets`).
   - **Install Command:** `cd ../.. && pnpm install --frozen-lockfile`
   - **Build Command:** `cd ../.. && pnpm turbo run build --filter=@hungphu/web`
2. Khai báo **Environment Variables** trên Vercel:
   - `NEXT_PUBLIC_API_URL`: `https://api.<ten-mien>`
   - `NEXT_PUBLIC_SITE_URL`: `https://<ten-mien-web>` (dùng cho `sitemap.xml`, `robots.txt`, `schema.org`, canonical)
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY`: Site Key thật từ Cloudflare Turnstile
   - `MAINTENANCE_MODE`: `false`

---

## 3. Triển khai `apps/api` + `apps/admin` + PostgreSQL 16 (VPS / Docker + Nginx)

### 3.1. Cài đặt, Migration & Build

```bash
pnpm install --frozen-lockfile
pnpm --filter @hungphu/api prisma:generate
pnpm turbo run build --filter=@hungphu/api --filter=@hungphu/admin
pnpm --filter @hungphu/api exec prisma migrate deploy
```

> Chỉ chạy `pnpm --filter @hungphu/api prisma:seed` **một lần duy nhất** khi khởi tạo database trống để tạo tài khoản `ADMIN` và 4 hệ sinh thái mặc định. **Tuyệt đối không** chạy `prisma migrate reset` hoặc `prisma db push --force-reset` trên production.

### 3.2. Cấu hình Nginx Reverse Proxy

- Bật HTTPS (Let's Encrypt hoặc Cloudflare Full Strict).
- Với `apps/api`: truyền đầy đủ header IP thật để NestJS `trust proxy` (đã bật sẵn) tính đúng rate limit `/auth/login` và `/contacts`:

```nginx
location / {
    proxy_pass http://127.0.0.1:4000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}

# Tắt buffering cho SSE realtime (/events/content) tới apps/web
location /events/content {
    proxy_pass http://127.0.0.1:4000/events/content;
    proxy_http_version 1.1;
    proxy_set_header Connection "";
    proxy_buffering off;
    proxy_cache off;
    proxy_read_timeout 3600s;
}
```

---

## 4. Checklist chuyển sang môi trường Production (Golive 06/01/2027)

- [ ] Đặt `NODE_ENV=production` cho `apps/api`.
- [ ] Tạo `JWT_SECRET` ngẫu nhiên mới >= 32 ký tự (`apps/api/src/config/env.ts` sẽ từ chối khởi động nếu trùng giá trị mẫu).
- [ ] Cấu hình `CORS_ORIGINS` khớp chính xác URL HTTPS của `apps/web` và `apps/admin` (phân cách bằng dấu phẩy, không dấu `/` cuối).
- [ ] Cấu hình `ADMIN_APP_URL` trỏ đúng URL HTTPS của `apps/admin`.
- [ ] Tạo `RESEND_API_KEY` thật, xác thực DNS tên miền (SPF/DKIM) trên Resend và cập nhật `MAIL_FROM`, `CONTACT_NOTIFY_EMAIL`.
- [ ] Xoay (rotate) `CLOUDINARY_API_SECRET` và cập nhật `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`.
- [ ] Tạo widget Cloudflare Turnstile thật và thay `TURNSTILE_SECRET_KEY` (`apps/api`) + `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (`apps/web`).
- [ ] Đăng nhập trang Admin (`/settings`) bằng tài khoản `ADMIN` để thay hotline, Zalo, email, địa chỉ, Google Maps và website khách sạn thật.
- [ ] Đổi mật khẩu mặc định của tài khoản `ADMIN` seed ban đầu.

---

## 5. Sao lưu & Khôi phục PostgreSQL (RTO 2–4h / RPO 24h)

- **Lịch tự động:** chạy `02:00` hằng ngày qua cron/systemd timer trên máy chủ DB:

```bash
BACKUP_FILE="/var/backups/hungphu/hungphu_$(date +%Y%m%d_%H%M%S).dump"
pg_dump -h 127.0.0.1 -p 5432 -U hungphu -Fc -f "$BACKUP_FILE" hung_phu_db
```

- **Lưu trữ & vòng đời:** đồng bộ file `.dump` sang Cloud Storage riêng (S3 / Cloudflare R2 / GCS tách khỏi VPS chạy app), giữ **7–30 ngày**.
- **Khôi phục khi sự cố:**

```bash
pg_restore -h 127.0.0.1 -p 5432 -U hungphu -d hung_phu_db --clean --if-exists "$BACKUP_FILE"
```

---

## 6. Bật / tắt chế độ Bảo trì (`MAINTENANCE_MODE`)

- Khi cần nâng cấp hoặc bảo trì `apps/web`:
  1. Đặt biến môi trường `MAINTENANCE_MODE=true` trên Vercel (`apps/web`) và **Redeploy**.
  2. `apps/web/proxy.ts` sẽ rewrite toàn bộ trang công khai về `/maintenance` với HTTP `503 Service Unavailable` (giữ nguyên `/maintenance`, `/_next`, `/images`, `/favicon.ico`, `/icon.webp`).
  3. Sau khi hoàn tất, đặt lại `MAINTENANCE_MODE=false` và Redeploy.
