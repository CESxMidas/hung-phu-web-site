# Bối cảnh dự án và trạng thái hiện tại (để AI mới tiếp quản)

> Đọc file này cùng với `AGENTS.md` (quy ước code) trước khi làm bất cứ việc gì. `AGENTS.md` nói "làm theo quy ước nào"; file này nói "dự án đang ở đâu, đã quyết gì, đã gặp lỗi gì".
> Cập nhật: 16/12/2026.

## 1. Dự án
Website giới thiệu hệ sinh thái của Công ty TNHH Đầu tư – Dịch vụ – Du lịch Hưng Phú: Cà phê Lomora, Siêu thị EcoMax Hưng Phú, Gà rán Five Star, Tiệc cưới (dữ liệu chưa có, tạm hiển thị "Đang cập nhật"). Tương lai: Du lịch lữ hành, Khách sạn (khách sạn có website riêng, chỉ đặt liên kết).
- Mục tiêu: quảng bá, không bán hàng online. Khách chính: cư dân khu đô thị Hưng Phú, chủ yếu dùng điện thoại.
- Người làm: **một lập trình viên (solo)**, làm việc bằng tiếng Việt, báo cáo tiến độ hằng ngày cho Tổng giám đốc qua Zalo.
- Mốc: bắt đầu code 10/12/2026, chạy chính thức dự kiến 06/01/2027. Tổng giám đốc duyệt và nghiệm thu.
- Tài liệu gốc: `docs/02-phan-tich-nghiep-vu/Báo cáo kỹ thuật website Hưng Phú.docx` (phạm vi, yêu cầu, kiến trúc, chỉ tiêu nghiệm thu, sao lưu, hỗ trợ). Nếu mâu thuẫn với file này, hỏi người dùng.

## 2. Công nghệ đã chốt (không tự đổi)
TypeScript toàn dự án; pnpm + Turborepo monorepo; Next.js (App Router) + Tailwind CSS v4 cho `apps/web` và `apps/admin`; NestJS (modular monolith, REST + Swagger) cho `apps/api`; PostgreSQL 16; Prisma 7 (`prisma` + `@prisma/client` + `@prisma/adapter-pg`); Zod; Cloudinary cho ảnh; Resend REST API (`fetch`, Node 24) cho email quản trị (đặt lại mật khẩu) và Gmail SMTP qua Nodemailer cho form liên hệ (sau này đổi sang email theo tên miền); GitHub Actions; Docker Compose cho Postgres cục bộ.
Phiên bản đang dùng: Next.js 16.5.1, React 19.3.1, Tailwind 4.3.3, Node 24, pnpm 12.23.0 (không tự nâng cấp pnpm).

## 3. Trạng thái repo
Repo GitHub: `hung-phu-web-site` (Private). Dùng một nhánh duy nhất **`main`** (dự án solo, đã gộp toàn bộ code vào `main` và xóa các nhánh cũ). Nhánh `main` có CI GitHub Actions chạy `prisma:generate`, `lint`, `typecheck`, `test`, `build`.
Đã làm xong và chạy được:
- Monorepo: `apps/web`, `apps/admin`, `apps/api`, `packages/config` (tsconfig, eslint, `theme.css` chứa token màu Tailwind v4), `packages/shared` (Zod, `slugifyVietnamese`, 5 quyền chi tiết, cấu hình giả cho thông tin chưa chốt), `packages/ui` (`Button`, `Header`, `Footer`, `BrandCard`), `packages/assets`, `infra/`, `docs/`, `design/`.
- `apps/api`: Swagger tại `/docs` (hỗ trợ cookie auth), `GET /health`, CORS theo `CORS_ORIGINS`, `trust proxy`, `OriginCheckGuard` chống CSRF, `ContentEventsModule` (`GET /events/content` SSE phát sự kiện thay đổi `brands`/`posts` kèm heartbeat ping 30s), `AuthModule` (JWT cookie `httpOnly` `hp_access_token` kèm `tokenVersion` đá phiên cũ, `LoginRateLimitService` 5 lần/15 phút + dọn RAM, `AuthGuard`, `RolesGuard`, `PermissionsGuard` 5 quyền chi tiết, `forgot-password` / `reset-password` / `activate` qua Resend REST API, `change-password` (tự cấp lại cookie mới cho phiên hiện tại), `complete-profile`, `PATCH /auth/profile`), `UsersModule` (`ADMIN`-only CRUD: tìm kiếm, sắp xếp cũ→mới, tạo Cách A sinh `slug` tiếng Việt + `devInviteUrl` 48h có fallback khi mail dev lỗi, `POST /users/:id/resend-invite` tạo lại link mời, khóa/mở khóa, xóa cứng giữ bài viết `onDelete: SetNull`), `BrandsModule` (công khai tự lọc `isActive` + `scheduledAt <= now`; quản trị CRUD đầy đủ kèm `galleryUrls` tối đa 10 ảnh con, thêm mới tự đẩy lên đầu `sortOrder = 1` + chống trùng slug `-2`/`-3`, sắp xếp `PATCH /admin/brands/reorder`, xóa `DELETE /admin/brands/:id`, bảo vệ `MANAGE_BRANDS`), `PostsModule` (công khai `GET /posts` & `GET /posts/:slug` tự lọc bài chưa đến giờ hẹn lịch; quản trị `/admin/posts` CRUD + `POST /admin/posts/:id/review` chỉ `ADMIN` duyệt/đặt lịch/trả nháp; bảo vệ `MANAGE_POSTS`), `MediaModule` (`POST /media/upload-signature` ký SHA-1 Cloudinary hỗ trợ `hungphu/avatars`, `hungphu/ecosystems`, `hungphu/posts`), Jest tests (13 suites, 53 test pass).
- `apps/admin`: cổng 3001, đồng bộ favicon + `title` template `%s | Hưng Phú CMS`, `cursor-pointer` toàn cục cho phần tử tương tác, helper `vn-datetime.ts` chuẩn giờ Việt Nam (`UTC+7`), `Providers` (`MotionConfig reducedMotion="user"` + `sonner`), shimmer Skeleton Loading (`TableSkeleton`, `CardSkeleton`, `FormSkeleton`), layout 50/50 `AuthSplitLayout`, `/login`, `/forgot-password`, `/reset-password`, `/activate`, `/onboarding`, `AdminShell` (sidebar cố định thu gọn 260px↔76px lưu `localStorage` + Radix Tooltip, drawer mobile, topbar chào + `RealtimeClock` VN + Radix DropdownMenu), `/dashboard`, `/ecosystems` (bảng desktop + card view mobile, animation `layout` đổi thứ tự, bấm cột Hệ sinh thái mở Modal xem nhanh (có dải ảnh con) + link Xem trên Web, form khóa cứng slug tự sinh kèm preview 2 đường dẫn `/vi/he-sinh-thai/...` & `/en/ecosystems/...`, upload Ảnh bìa chính + chọn nhiều ảnh con cùng lúc tối đa 10 ảnh kèm tiến độ & đổi thứ tự trái/phải/xóa, 3 chế độ hiển thị gồm Hẹn giờ VN `UTC+7`; `/brands` tự chuyển hướng về `/ecosystems`), `/posts` (bảng Bài viết, lọc trạng thái, form song ngữ khóa cứng slug tự sinh + preview 2 đường dẫn `/vi/tin-tuc/...` & `/en/news/...` + upload Cloudinary `hungphu/posts`, hẹn giờ theo giờ VN `UTC+7` ở cả Thêm & Sửa, modal **Duyệt bài** cho `ADMIN`), `/users`, `/profile`, `/change-password`, `/account` (redirect `/profile`).
- Prisma 7 (`prisma.config.ts`, `schema.prisma` với `users`, `password_reset_tokens`, `brands` (có `scheduled_at`, `gallery_urls`), `posts`, `contacts`, `seed.mts` dùng `bcryptjs`), `PrismaModule` (`@Global()`), và schema Zod tương ứng trong `packages/shared`.
- `docker-compose.yml`: Postgres 16 (cổng mặc định **5433**), healthcheck, volume.
- CI: `.github/workflows/ci.yml` (sinh Prisma client, lint, typecheck, test, build trên Pull Request).
- Font Be Vietnam Pro nạp bằng `next/font`. Màu: Emerald #123D35, Navy #244C78, Champagne Gold #C5A46D, Ivory #F2EFE6, White, Charcoal #343B3A.
- `apps/web`: cổng 3000, đồng bộ favicon, `loading.tsx` skeleton, `LiveContentSync` (kết nối SSE `GET /events/content` tự `router.refresh()` khi Admin đổi dữ liệu, kết hợp `force-dynamic` trên các trang động), `SafeBrandImage` (fallback ảnh an toàn cho domain ngoài Cloudinary), đa ngôn ngữ `/vi` & `/en` (chuyển ngôn ngữ giữ đúng trang: `/vi/he-sinh-thai` ↔ `/en/ecosystems`, `/vi/he-sinh-thai/[slug]` ↔ `/en/ecosystems/[slug]`, `/vi/tin-tuc` ↔ `/en/news`, `/vi/tin-tuc/[slug]` ↔ `/en/news/[slug]`, `/vi/chinh-sach-bao-mat` ↔ `/en/privacy-policy`; giữ redirect từ route cũ `/thuong-hieu` & `/brands`), `SiteHeader` + `Footer` + `BrandCard` (`packages/ui`), Trang chủ (Hero Khu đô thị Hưng Phú, Hệ sinh thái 4 cột nối thật `GET /brands` kèm tìm kiếm `?q=`, Tòa nhà Thương mại Hưng Phú, mục Tin tức & Sự kiện nổi bật 3 bài mới nhất nối `GET /posts`), Trang danh sách Hệ sinh thái riêng (`/vi/he-sinh-thai` ↔ `/en/ecosystems` kèm ô tìm kiếm `?q=`), Trang chi tiết Hệ sinh thái (`EcosystemGallery` dùng Embla Carousel autoplay 3.5s + dải ảnh con đồng bộ + Lightbox phóng to, kèm bài viết liên quan thuộc đơn vị & `statusBadge` cho các đơn vị khác) & Tin tức + `generateMetadata` (`hreflang` vi/en, Open Graph), trang 404/500 thân thiện, cấu hình `res.cloudinary.com` trong `next.config.ts`.
- **Việc dọn dẹp nhỏ (chưa cần gấp):**
  - Đồng nhất phiên bản ESLint giữa `apps/web` (`^10`) và `packages/ui` (`^9.25.0`).
  - Ghi chú ngắn trong `README.md`: chạy `pnpm build` (hoặc `pnpm dev` ở gốc) trước khi chạy `pnpm --filter @hungphu/web dev` riêng để `packages/ui/dist` và `packages/shared/dist` có sẵn.
- **Lưu ý triển khai:** `apps/admin` và `apps/api` phải dùng cùng tên miền gốc để cookie `httpOnly` (`sameSite: 'lax'`) hoạt động; khi chạy sau Nginx/reverse proxy phải bật `trust proxy` trong NestJS/Express để rate limit lấy đúng IP thật của client.
**Chưa làm:** form liên hệ end-to-end (frontend + backend + SMTP + reCAPTCHA/Turnstile), `sitemap.xml`/`robots.txt`/schema.org đầy đủ, kiểm thử E2E Playwright, triển khai chính thức.

## 4. Môi trường của người dùng
- Windows, PowerShell, VS Code. Mọi lệnh hướng dẫn nên là PowerShell (ví dụ `Copy-Item`, `Select-String`, `Test-Path`, không dùng `cp`, `grep`).
- Máy đã cài sẵn **PostgreSQL 16 của Windows ở cổng 5432** (pgAdmin). Vì vậy Postgres trong Docker dùng cổng **5433**. Không dùng 5432 cho dự án.
- Thông số kết nối cục bộ: host `localhost`, port `5433`, database `hung_phu_db`, user `hungphu`, mật khẩu dev `change_me_local_only` (chỉ cho máy cục bộ).
- Các file `.env` thật (ở gốc, `apps/api/.env`, `apps/web/.env.local`, `apps/admin/.env.local`) do người dùng tự quản. AI chỉ sửa các file `.env.example`, không tạo hay sửa `.env` thật, không đưa bí mật vào Git.
- Cổng: web 3000, admin 3001, api 4000.

## 5. Các lỗi đã gặp (đừng lặp lại)
1. **CI không có `dist`.** Máy sạch chưa build `packages/shared` và `packages/ui`, nên `typecheck` của web báo "Cannot find module '@hungphu/shared'". Đã sửa bằng `dependsOn: ["^build"]` trong `turbo.json`. Luôn kiểm tra từ trạng thái sạch (xóa `dist`, `.turbo`, rồi `pnpm install --frozen-lockfile`) trước khi báo xong.
2. **Build qua không có nghĩa chạy được.** Từng thiếu `class-validator` và `class-transformer` (chỉ lộ khi khởi động api). Sau khi sửa api phải **chạy thật** (`pnpm --filter @hungphu/api dev`, gọi `/health`) chứ không chỉ build.
3. **Api phải nạp `.env`.** Đã thêm bước `process.loadEnvFile` trong `env.ts`; nếu không có file thì bỏ qua êm (cần cho CI và máy chủ thật).
4. **Tailwind v4** dùng `@tailwindcss/postcss` (đã đối chiếu tài liệu chính thức). Không dùng `tailwind.config.ts` hay preset. Token màu khai báo bằng `@theme` trong `packages/config/theme.css`.
5. **`moduleResolution`:** Next.js/UI dùng `bundler`; api và shared dùng `nodenext` (CommonJS). Không dùng `ignoreDeprecations`.
6. File Next.js tự sinh (`next-env.d.ts`, `tsconfig.tsbuildinfo`, `apps/*/AGENTS.md`) đã được đưa vào `.gitignore`.
7. Dễ gõ nhầm khi sửa tay `docker-compose.yml` hoặc `.env`; khi lỗi lạ, dùng `git diff` để xem thay đổi.

## 6. Quyết định đã chốt với Tổng giám đốc / IT
- Chốt phạm vi ngày 10/12/2026; yêu cầu thêm sau đó vẫn làm song song và tính vào kế hoạch.
- Trang quản trị 2 vai trò: ADMIN và EDITOR. Bài viết: nháp, chờ duyệt, xuất bản, có đặt lịch đăng. Một nhóm nhân viên cập nhật toàn bộ nội dung.
- Hai ngôn ngữ vi/en, bắt buộc có đủ cả hai khi tạo nội dung. URL tiền tố /vi, /en; đổi slug thì chuyển hướng 301.
- Form liên hệ: lưu cơ sở dữ liệu trước, gửi email sau; reCAPTCHA v3 hoặc Cloudflare Turnstile, giới hạn 3–5 lần/IP/15 phút, honeypot, làm sạch dữ liệu; có ô đồng ý (không tích sẵn), banner cookie; dữ liệu giữ 24 tháng (xóa trong 72 giờ khi khách yêu cầu).
- Chỉ tiêu: Lighthouse 90–100 ở các trang công khai; form phản hồi 1–3 giây; LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1.
- Sao lưu: RTO 2–4 giờ, RPO 24 giờ, sao lưu 02:00 hằng ngày, giữ 7–30 ngày, lưu Cloud Storage riêng. Môi trường thử tách khỏi môi trường thật. Hỗ trợ sau bàn giao 90 ngày.
- Mã nguồn, tài khoản dịch vụ, tên miền, hosting đứng tên công ty.

## 7. Còn chờ từ Tổng giám đốc (dùng giá trị giả, đặt trong một file cấu hình duy nhất)
Hotline, số Zalo, email công ty, tên miền, nhà cung cấp hosting và chi phí, dữ liệu Tiệc cưới, font chữ chính thức, file logo vector, liên kết website khách sạn. Repo đã nối với Vercel (link `hung-phu-web-site.vercel.app`): khi triển khai monorepo cần đặt Root Directory `apps/web` và lệnh build qua Turborepo.

## 8. Việc tiếp theo (mốc Demo 25/12/2026, làm lần lượt trên `main`)
1. **Form liên hệ** end-to-end (`POST /contacts` lưu DB trước gửi email sau, honeypot, rate limit IP, ô đồng ý, banner cookie + trang `/vi/lien-he`, `/en/contact` + trang quản lý `/contacts` trong `apps/admin`).
2. **SEO nâng cao & tối ưu Lighthouse (>= 90):** `sitemap.xml`, `robots.txt`, dữ liệu có cấu trúc `schema.org`, kiểm tra responsive 360px–1920px.
3. **Kiểm thử E2E & Đóng gói Demo 25/12:** test Playwright cho form liên hệ, chạy thử toàn luồng, viết `docs/deploy-guide.md` chuẩn bị triển khai chính thức 06/01/2027.

## 9. Cách làm việc với người dùng
- Người dùng làm một mình, đang vừa làm vừa học: giải thích ngắn gọn vì sao, đưa lệnh PowerShell chạy được ngay, nói rõ chạy ở đâu (thư mục gốc hay trong app) và kết quả mong đợi.
- **Trước khi viết code, liệt kê kế hoạch (file sẽ tạo/sửa) và chờ duyệt.** Mỗi bước nhỏ một commit (`feat:`, `fix:`, `chore:`, `docs:`).
- Trước khi báo xong phải chạy thật: lint, typecheck, build từ trạng thái sạch, và với api là khởi động rồi gọi thử. Báo trung thực những gì chưa kiểm tra.
- Không thêm thư viện hay đổi công nghệ khi chưa hỏi; không giả định phiên bản, đối chiếu tài liệu chính thức khi không chắc.
- Không đưa bí mật, mật khẩu thật hay file `.env` vào Git.
