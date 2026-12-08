# Hưng Phú Website — Monorepo

Dự án nền tảng web chính thức của **Công ty TNHH Đầu tư – Dịch vụ – Du lịch Hưng Phú**, được tổ chức theo kiến trúc **Monorepo** nhằm tách biệt rõ ràng giữa giao diện khách hàng, hệ thống API xử lý nghiệp vụ và cổng quản trị nội dung (CMS), đồng thời tối ưu cho việc triển khai độc lập từng phân hệ trên Vercel hoặc Render.

---

## 1. Cấu trúc Monorepo

```text
hung-phu-website/
├── frontend/                  # Giao diện khách hàng (Next.js / React)
│   ├── public/images/         # Tài nguyên hình ảnh tĩnh
│   └── src/
│       ├── components/        # UI components tái sử dụng
│       ├── pages/             # Các trang giao diện (Trang chủ, Tour, Đầu tư, Dịch vụ...)
│       └── styles/            # Stylesheet / Tailwind / CSS Modules
├── backend/                   # Hệ thống API (Node.js / Express / NestJS)
│   └── src/
│       ├── controllers/       # Xử lý request/response
│       ├── middlewares/       # Auth, validation, rate-limit, error handler
│       ├── models/            # Schema / Entity dữ liệu
│       ├── routes/            # Định tuyến API endpoints
│       └── services/          # Logic nghiệp vụ (Tour, Booking, Thanh toán VNPay...)
├── cms/                       # Trang quản trị nội dung (Admin Portal)
│   └── src/
│       ├── components/        # UI components cho trang quản trị
│       └── modules/
│           ├── manage-tours/        # Quản lý tour du lịch
│           ├── manage-bookings/     # Quản lý đơn đặt tour / dịch vụ
│           ├── manage-investments/  # Quản lý danh mục đầu tư
│           └── site-settings/       # Cấu hình chung website
├── database/                  # File seed dữ liệu mẫu & migration (SQL/JSON)
├── docs/                      # Tài liệu dự án (Word, Excel, PDF)
│   ├── 01-de-xuat-bao-gia/
│   ├── 02-phan-tich-nghiep-vu/
│   ├── 03-thiet-ke-db/
│   ├── 04-noi-dung-du-lieu/
│   ├── 05-bao-cao-tien-do/
│   ├── 06-nghiem-thu-hdsd/
│   └── tai-lieu-mat/          # Tài liệu nội bộ (không đẩy lên Git)
├── design/                    # Bộ nhận diện, logo, file thiết kế gốc (không đẩy lên Git)
├── .env.example               # Mẫu biến môi trường cho toàn bộ phân hệ
├── .gitignore                 # Quy tắc loại trừ file/thư mục khỏi Git
├── .prettierrc                # Cấu hình chuẩn format code
└── README.md
```

---

## 2. Cấu hình Biến môi trường

Sao chép nội dung từ `.env.example` vào `.env` hoặc `.env.local` tương ứng tại từng phân hệ (`frontend/`, `backend/`, `cms/`) hoặc khai báo trực tiếp trên trang quản trị biến môi trường của Vercel / Render:

- **Frontend**: `NEXT_PUBLIC_API_URL`
- **Backend**: `PORT`, `DATABASE_URL`, `JWT_SECRET`, `CLOUDINARY_URL`, `VNPAY_TMN_CODE`
- **CMS**: `NEXT_PUBLIC_CMS_API_URL`

---

## 3. Hướng dẫn Deploy Độc lập (Vercel & Render)

Mô hình Monorepo cho phép trỏ nhiều dịch vụ deploy khác nhau vào cùng một Git repository thông qua cấu hình **Root Directory**.

### A. Cấu hình Root Directory

Tạo 3 project/service riêng biệt từ cùng một repository và thiết lập **Root Directory** tương ứng:

| Phân hệ | Nền tảng đề xuất | Root Directory | Biến môi trường cần thiết |
| :--- | :--- | :--- | :--- |
| **Frontend** (Khách hàng) | Vercel | `frontend` | `NEXT_PUBLIC_API_URL` |
| **CMS** (Admin Portal) | Vercel | `cms` | `NEXT_PUBLIC_CMS_API_URL` |
| **Backend** (API Server) | Render | `backend` | `PORT`, `DATABASE_URL`, `JWT_SECRET`, `CLOUDINARY_URL`, `VNPAY_TMN_CODE` |

### B. Bật "Ignored Build Step" để tránh build chéo

Khi đẩy code mới (ví dụ chỉ sửa tài liệu trong `docs/` hoặc sửa giao diện trong `frontend/`), các phân hệ không liên quan không cần build lại. Cần bật bộ lọc thay đổi cho từng service:

1. **Trên Vercel (`frontend` và `cms`)**:
   - Vào **Project Settings → Git → Ignored Build Step**.
   - Chọn **Custom** và nhập lệnh kiểm tra thay đổi trong chính thư mục Root Directory hiện tại:
     ```bash
     git diff --quiet HEAD^ HEAD ./
     ```
   - Khi exit code = `1` (có thay đổi trong thư mục đó), Vercel sẽ tiến hành build. Khi exit code = `0` (không có thay đổi), Vercel sẽ bỏ qua lượt build.

2. **Trên Render (`backend`)**:
   - Vào **Service Settings → Build & Deploy → Build Filters**.
   - Thêm đường dẫn vào **Included Paths**:
     ```text
     backend/**
     ```
   - Render sẽ chỉ kích hoạt build và deploy lại API khi có commit chạm tới thư mục `backend/`.
