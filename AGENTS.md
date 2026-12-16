# Hướng dẫn cho AI: dự án website Hưng Phú

> Đặt file này ở thư mục gốc repo `hungphu-website`. Dùng được với GitHub Copilot (copy vào `.github/copilot-instructions.md`), Claude Code (đổi tên thành `CLAUDE.md`), Cursor (`.cursor/rules`). Phần "Prompt khởi động" ở cuối dùng để dán vào khung chat.

## 1. Bối cảnh
Website giới thiệu hệ sinh thái của Công ty TNHH Đầu tư – Dịch vụ – Du lịch Hưng Phú: Cà phê Lomora, Siêu thị EcoMax Hưng Phú, Gà rán Five Star, Tiệc cưới. Tương lai thêm Du lịch lữ hành và Khách sạn (khách sạn có website riêng, chỉ liên kết). Mục tiêu là quảng bá, không bán hàng online. Khách chính là cư dân khu đô thị Hưng Phú, dùng điện thoại là chủ yếu.

Người làm: một lập trình viên (solo). Thời gian: 10/12/2026 đến 06/01/2027. Ưu tiên code đơn giản, dễ đọc, dễ bàn giao cho người khác.

## 2. Công nghệ (không tự đổi)
- TypeScript cho toàn bộ dự án (bật `strict`).
- Monorepo: pnpm + Turborepo.
- `apps/web`: Next.js (App Router), Tailwind CSS, trang công khai, đa ngôn ngữ vi/en.
- `apps/admin`: Next.js, trang quản trị, đăng nhập riêng.
- `apps/api`: NestJS theo kiểu modular monolith, REST + OpenAPI (Swagger), PostgreSQL.
- `packages/shared`: kiểu dữ liệu và schema Zod dùng chung cho web, admin, api.
- `packages/ui`: thành phần giao diện dùng chung (Header, Footer, Card, Button...).
- `packages/config`: cấu hình ESLint, Prettier, tsconfig, Tailwind preset.
- Ảnh và video: Cloudinary. Email: Nodemailer qua Gmail SMTP (sau này đổi sang dịch vụ email theo tên miền). CI: GitHub Actions. Chạy cục bộ: Docker Compose (PostgreSQL).
- ORM: <điền Prisma hoặc TypeORM sau khi chốt>.
- Hosting chưa chốt, không viết code phụ thuộc một nhà cung cấp cụ thể.

## 3. Cấu trúc thư mục
```
hungphu-website/
├── apps/
│   ├── web/        # website công khai
│   ├── admin/      # trang quản trị
│   └── api/        # backend NestJS (modules: auth, users, brands, products, posts, promotions, contacts, media)
├── packages/
│   ├── shared/     # kiểu dữ liệu, Zod, hằng số
│   ├── ui/         # component dùng chung
│   └── config/     # eslint, prettier, tsconfig, tailwind preset
├── docs/           # tài liệu kỹ thuật, hướng dẫn triển khai, hướng dẫn quản trị
├── infra/          # docker, nginx, script
├── .github/workflows/
├── docker-compose.yml
├── .env.example
└── package.json, pnpm-workspace.yaml, turbo.json
```

## 4. Quy ước đặt tên
| Đối tượng | Quy ước | Ví dụ |
| --- | --- | --- |
| Thư mục | kebab-case | `gioi-thieu`, `product-card` |
| File component React | PascalCase | `ProductCard.tsx` |
| File thường, dịch vụ | kebab-case | `format-price.ts` |
| Biến, hàm | camelCase, tên rõ nghĩa | `getBrandBySlug` |
| Hằng số, biến môi trường | UPPER_SNAKE_CASE | `DATABASE_URL` |
| Kiểu, class | PascalCase | `Brand` |
| Bảng, cột cơ sở dữ liệu | snake_case, bảng số nhiều | `contacts`, `created_at` |
| Màu trong Tailwind | đặt theo vai trò | `brand-primary` |
| Nhánh Git | `main`, `develop`, `feature/tên-việc`, `fix/tên-lỗi` | `feature/contact-form` |
| Commit | `feat:`, `fix:`, `docs:`, `chore:`, `refactor:` | `feat: add contact form` |

Tên biến, hàm, thư mục viết bằng tiếng Anh. Nội dung hiển thị cho khách viết tiếng Việt và tiếng Anh, lấy từ file i18n hoặc cơ sở dữ liệu, không viết cứng trong code.

## 5. Nhận diện giao diện
- Màu: Emerald `#123D35` (chủ đạo, khoảng 50%), Navy `#244C78` (20%), Champagne Gold `#C5A46D` (10%, chỉ dùng cho điểm nhấn, không dùng làm màu chữ trên nền trắng vì độ tương phản thấp), Ivory `#F2EFE6` (nền dịu), White `#FFFFFF`, Charcoal `#343B3A` (chữ chính).
- Token Tailwind: `brand-primary`, `brand-secondary`, `brand-accent`, `surface-soft`, `surface`, `text-main`.
- Logo: bàn tay đỡ cây dừa, chữ "HƯNG PHÚ", khẩu hiệu "Cuộc sống thăng hoa". Đặt logo trên nền Ivory hoặc trắng.
- Font: dùng font miễn phí hỗ trợ tiếng Việt (gợi ý Be Vietnam Pro hoặc Inter), cấu hình tập trung một chỗ.
- Mobile-first. Mốc rộng: 640, 768, 1024, 1280, 1536 px. Kiểm tra ở 360, 390, 430, 768, 1024, 1280, 1440, 1920 px.
- Có hiệu ứng chuyển động nhẹ, tôn trọng `prefers-reduced-motion`.
- Quy trình thiết kế UI/UX chuẩn:
  - **Giai đoạn 1 – Khởi tạo & Design System:** Khi tạo dự án mới, trang mới hoặc component phức tạp, luôn đọc `.agents/skills/ui-ux-pro-max/SKILL.md` và `.agents/skills/frontend-design/SKILL.md` trước để chốt bảng màu, typography, phân cấp thị giác và layout chuẩn (tuyệt đối tránh giao diện mẫu mặc định chung chung).
  - **Giai đoạn 2 – Tinh chỉnh & Hoàn thiện:** Sau khi dựng xong giao diện hoặc khi nhận yêu cầu sửa UI/UX, ưu tiên đọc `.agents/skills/impeccable/SKILL.md` để áp dụng các tiêu chuẩn về khoảng cách, độ tương phản, responsive và chuyển động mượt mà.

## 6. Yêu cầu chất lượng
- Tiêu chí: Lighthouse từ 90 ở Performance, SEO, Best Practices, Accessibility; LCP không quá 2,5 giây, INP không quá 200 ms, CLS không quá 0,1.
- Truy cập được (WCAG 2.2 AA cơ bản): tương phản tối thiểu 4,5:1, nút chạm khoảng 44 px, ảnh có `alt`, điều hướng bằng bàn phím được.
- Ảnh dùng `next/image`, định dạng WebP, tải lười (lazy) khi cần, có ảnh dự phòng khi lỗi.
- SEO: mỗi trang có title và description riêng, Open Graph, `sitemap.xml`, `robots.txt`, `hreflang` vi/en, dữ liệu có cấu trúc (schema.org) cho doanh nghiệp.
- Có trang 404, 500 và bảo trì thân thiện, không lộ thông tin kỹ thuật.

## 7. Form liên hệ và bảo mật
- Thứ tự xử lý: kiểm tra dữ liệu bằng Zod, lưu vào bảng `contacts`, sau đó mới gửi email. Lỗi gửi email không được làm mất dữ liệu; ghi trạng thái `email_failed` để thử lại.
- Chống spam: reCAPTCHA v3 hoặc Cloudflare Turnstile, giới hạn 3 đến 5 lần mỗi IP trong 15 phút (trả 429), trường honeypot ẩn, làm sạch dữ liệu đầu vào.
- Có ô đồng ý thu thập dữ liệu (không tích sẵn, bắt buộc tích mới gửi được), link chính sách bảo mật ở chân trang và dưới form, banner cookie ở lần truy cập đầu.
- Mật khẩu băm bằng bcrypt hoặc argon2; không bao giờ commit bí mật. Mọi khóa, mật khẩu để trong `.env`, chỉ commit `.env.example`.
- Phân quyền trang quản trị: `admin` (toàn quyền) và `editor` (nhập nội dung). Bài viết đi theo luồng nháp, chờ duyệt, xuất bản, có đặt lịch đăng.

## 8. Cách làm việc với AI
1. Trước khi viết code, tóm tắt ngắn kế hoạch (file nào tạo hoặc sửa), rồi mới làm.
2. Làm từng việc nhỏ, mỗi lần một nhánh `feature/...`, mỗi việc một commit rõ ràng.
3. Không thêm thư viện mới nếu chưa hỏi; nếu cần thì nêu lý do và phương án thay thế.
4. Không đổi cấu trúc thư mục, công nghệ hay quy ước đặt tên ở mục trên khi chưa được đồng ý.
5. Tái sử dụng component trong `packages/ui` và kiểu trong `packages/shared`; không sao chép code giữa các app.
6. Mọi dữ liệu vào (form, API) kiểm tra bằng Zod; kiểu dùng chung đặt trong `packages/shared`.
7. Viết kiểm thử cho logic quan trọng: Jest hoặc Vitest cho backend, Playwright cho form liên hệ. Chạy `lint`, `typecheck`, `test` trước khi báo là xong.
8. Viết chú thích ngắn bằng tiếng Việt cho đoạn logic khó; tên và tài liệu API bằng tiếng Anh.
9. Nếu yêu cầu chưa rõ hoặc có hai cách làm hợp lý, hỏi lại một câu ngắn thay vì tự đoán.
10. Khi xong, báo: đã làm gì, chạy lệnh nào để kiểm tra, còn gì chưa làm.

## 9. Việc chưa chốt (không tự bịa)
Hotline, số Zalo, email công ty, tên miền, hosting, dữ liệu mảng Tiệc cưới, file logo vector. Dùng giá trị giả rõ ràng (ví dụ `0xxx xxx xxx`) và đặt trong một file cấu hình duy nhất để thay sau.

---

## Prompt khởi động (dán vào khung chat của AI)

```
Hãy đọc kỹ file AGENTS.md ở thư mục gốc, đó là quy ước bắt buộc của dự án.

Việc hôm nay (10/12): khởi tạo monorepo hungphu-website.
1. Tạo cấu trúc thư mục đúng như mục 3 (apps/web, apps/admin, apps/api, packages/shared, ui, config, docs, infra).
2. Cấu hình pnpm workspace, Turborepo, tsconfig strict dùng chung, ESLint và Prettier dùng chung.
3. apps/web và apps/admin: Next.js App Router + Tailwind, tải token màu ở mục 5 từ packages/config.
4. apps/api: NestJS, kết nối PostgreSQL, bật Swagger tại /docs, có endpoint kiểm tra sức khỏe /health.
5. docker-compose.yml chạy PostgreSQL, và .env.example cho cả ba app.
6. GitHub Actions chạy lint, typecheck và build trên mỗi Pull Request.

Trước khi viết code, hãy liệt kê kế hoạch từng bước và các file sẽ tạo, chờ tôi đồng ý rồi mới làm. Sau khi xong, cho tôi các lệnh để chạy và kiểm tra từng app.
```
