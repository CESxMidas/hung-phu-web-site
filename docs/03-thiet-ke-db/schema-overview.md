# Thiết kế cơ sở dữ liệu — Website Hưng Phú

> Cập nhật: 16/12/2026 · PostgreSQL 16 (Docker cổng `5433`) · Prisma 7 (`apps/api/prisma/schema.prisma`)

## 1. Danh sách bảng (5 bảng)

| Bảng | Mục đích | Ghi chú chính |
| --- | --- | --- |
| `users` | Tài khoản quản trị (`ADMIN`, `EDITOR`) | `slug` duy nhất, `permissions String[]`, `password_hash` nullable (chờ kích hoạt Cách A), `token_version` (đá phiên cũ khi đổi/reset mật khẩu), `avatar_url`, `phone`, `date_of_birth`, `profile_completed`, `is_active` |
| `password_reset_tokens` | Token mời kích hoạt (48h) & đặt lại mật khẩu (15 phút) | Lưu `token_hash` (SHA-256, unique), `expires_at`, `used_at`, liên kết `user_id` (`onDelete: Cascade`) |
| `brands` | Đơn vị trong Hệ sinh thái Hưng Phú | Song ngữ `name_vi`/`name_en`, `description_vi`/`description_en`, `slug` (unique), `logo_url` (ảnh bìa chính), `gallery_urls String[]` (tối đa 10 ảnh con), `external_url`, `is_active`, `scheduled_at` (hẹn giờ hiển thị), `sort_order` |
| `posts` | Bài viết / Tin tức song ngữ | `slug` (unique), `title_vi`/`en`, `excerpt_vi`/`en`, `content_vi`/`en`, `thumbnail_url`, `status` (`DRAFT`, `PENDING_REVIEW`, `PUBLISHED`), `published_at`, `scheduled_at`, `author_id` (`onDelete: SetNull`), `brand_id` (`onDelete: SetNull`) |
| `contacts` | Yêu cầu liên hệ của khách hàng | `full_name`, `phone`, `email`, `subject`, `message`, `consent_accepted`, `status` (`NEW`, `EMAIL_FAILED`, `PROCESSED`), `ip_address` |

## 2. Quan hệ & Ràng buộc an toàn
- `users (1) — (N) password_reset_tokens`: xóa user tự động xóa token (`Cascade`).
- `users (1) — (N) posts`: `author_id` cho phép `NULL` (`SetNull`) — khi xóa cứng nhân viên nghỉ việc, bài viết của công ty không bị mất.
- `brands (1) — (N) posts`: `brand_id` cho phép `NULL` (`SetNull`) — khi xóa một đơn vị Hệ sinh thái, bài viết liên quan vẫn giữ nguyên.

## 3. Migrations đã áp dụng
- `20261215125752_init`: khởi tạo 4 bảng nền (`users`, `brands`, `posts`, `contacts`).
- `add_password_reset_tokens`: bảng token đặt lại mật khẩu / mời kích hoạt.
- `add_user_token_version`: cột `token_version` vô hiệu phiên cũ.
- `add_user_profile_permissions_and_post_set_null`: hồ sơ nhân viên, phân quyền chi tiết, `Post.authorId` `SetNull`.
- `add_brand_scheduled_at`: hẹn giờ tự động hiển thị Hệ sinh thái.
- `add_brand_gallery_urls`: danh sách ảnh con cho Hệ sinh thái.
