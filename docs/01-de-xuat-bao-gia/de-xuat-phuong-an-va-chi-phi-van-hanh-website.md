# TỜ TRÌNH ĐỀ XUẤT PHƯƠNG ÁN & DỰ TRÙ CHI PHÍ VẬN HÀNH WEBSITE

- **Đơn vị:** Công ty TNHH Đầu tư – Dịch vụ – Du lịch Hưng Phú (MSDN: `1301037083`)
- **Kính gửi:** Tổng Giám đốc
- **Ngày lập:** 23/12/2026
- **Mục đích:** Trình duyệt phương án hạ tầng, tên miền và ngân sách vận hành hằng năm để kịp triển khai chính thức (Golive) ngày **06/01/2027**.

---

## 1. Hiện trạng hoàn thiện sẵn sàng cho buổi Demo 25/12/2026

Hệ thống website và trang quản trị nội dung (CMS) đã hoàn thiện toàn bộ các hạng mục cốt lõi theo phạm vi chốt ngày 10/12/2026 (cùng các hạng mục bổ sung thực tế):

- **Website công khai song ngữ Việt / Anh (Mobile-first):** Trang chủ (Hero Slider 2 chế độ), Trang Giới thiệu (hồ sơ doanh nghiệp, 4 trụ cột & 22 ngành nghề ĐKDN, bản đồ Google Maps), Hệ sinh thái 4 đơn vị (Cà phê Lomora, Siêu thị EcoMax, Gà rán Five Star, Nhà hàng Tiệc cưới Eco Garden — có thư viện 10 ảnh, SĐT gọi nhanh `tel:`, giờ mở cửa & địa chỉ riêng), Tin tức (tìm kiếm, lọc, phân trang), Tuyển dụng (5 mục + Modal nộp file/link CV), Form Liên hệ (chống spam Cloudflare Turnstile + lưu CSDL trước khi gửi email), Chính sách bảo mật & Chế độ bảo trì.
- **Hệ thống quản trị CMS nội bộ (2 vai trò Quản lý & Nhân viên):** quản lý Banner, Hệ sinh thái, Tin tức (quy trình nháp → chờ duyệt → duyệt xuất bản/hẹn lịch + lưu lịch sử sửa vĩnh viễn), Trang Giới thiệu, Tuyển dụng & tiếp nhận CV, Liên hệ, Cài đặt thông tin & pháp lý ĐKDN, Quản lý nhân viên. Dữ liệu cập nhật tự đồng bộ tức thì lên website.
- **Chất lượng kỹ thuật:** 108/108 kiểm thử tự động Backend pass, 10/10 kiểm thử giao diện E2E pass, tối ưu tốc độ Lighthouse (Desktop 100/100/100/100, Mobile Accessibility/SEO/Best Practices 100, CLS = 0).

---

## 2. Yêu cầu kỹ thuật tối thiểu của hạ tầng vận hành

Website Hưng Phú là hệ thống tự lập trình gồm 4 thành phần cần hoạt động ổn định 24/7:
1. **Website công khai** (`Next.js`) — ưu tiên tốc độ tải nhanh cho cư dân dùng 4G tại Khu đô thị Hưng Phú và khu vực Vĩnh Long / miền Tây.
2. **Trang quản trị CMS** (`Next.js`) — sử dụng nội bộ trên máy tính/laptop cho phòng Kỹ thuật & Marketing.
3. **Máy chủ xử lý API & đồng bộ thời gian thực** (`NestJS` + `SSE`) — cần hoạt động liên tục (không ngủ đông) và nằm cùng tên miền gốc với trang quản trị để đảm bảo bảo mật phiên đăng nhập (`httpOnly cookie`).
4. **Cơ sở dữ liệu** (`PostgreSQL 16`) — lưu nội dung, liên hệ khách hàng và hồ sơ ứng tuyển (CV), bắt buộc sao lưu tự động lúc `02:00` hằng ngày sang kho lưu trữ riêng (RTO 2–4 giờ, RPO 24 giờ).

---

## 3. So sánh 3 phương án hạ tầng & dự trù chi phí vận hành

> *Ghi chú: Bảng giá dưới đây là mức ước tính tham khảo theo mặt bằng nhà cung cấp uy tín năm 2026 (tỷ giá tham khảo ~25.500 đ/USD, chưa bao gồm VAT 8–10% nếu phát sinh). Toàn bộ tài khoản tên miền, máy chủ và dịch vụ đều đăng ký **đứng tên Công ty TNHH Đầu tư – Dịch vụ – Du lịch Hưng Phú**.*

### 3.1. Bảng so sánh tổng quan

| Tiêu chí | Phương án 1: VPS Việt Nam trọn gói ⭐ *(Khuyến nghị)* | Phương án 2: Lai Cloud (Vercel + VPS nhỏ) | Phương án 3: Cloud Managed quốc tế toàn phần |
| --- | --- | --- | --- |
| **Kiến trúc** | 1 VPS đặt tại Việt Nam (Docker chạy Web + Admin + API + PostgreSQL + Nginx) + Cloudflare CDN + Backup R2 | Website công khai chạy trên Vercel; Admin + API + PostgreSQL chạy trên 1 VPS Việt Nam | Vercel Pro (Web/Admin) + Render/Railway (API) + Supabase/Neon Pro (Managed PostgreSQL) |
| **Tốc độ truy cập tại Việt Nam** | **Rất nhanh** (ping 10–25 ms, không phụ thuộc cáp quang biển) | Nhanh ở lớp tĩnh, nhưng gọi API về VN thêm bước trung gian | Trung bình – khá (ping 50–180 ms, dễ chậm khi đứt cáp quang biển) |
| **Độ ổn định & bảo mật phiên CMS** | **Cao nhất** — Web, Admin, API cùng hệ thống & tên miền gốc, hỗ trợ SSE 24/7 mượt | Tốt, nhưng phải cấu hình & theo dõi 2 nền tảng tách rời | Tốt, vận hành nhàn (nhà cung cấp quản trị OS/DB) |
| **Hóa đơn VAT & thanh toán** | **Xuất hóa đơn VAT Việt Nam đầy đủ**, chuyển khoản công ty | Chỉ VPS có hóa đơn VAT VN; Vercel thanh toán thẻ USD | Toàn bộ thanh toán thẻ USD quốc tế, khó hạch toán VAT |
| **Sao lưu dữ liệu (Backup ngày)** | Tự động `02:00` hằng ngày đẩy lên Cloudflare R2 (giữ 30 ngày, `0 đ`) | Tự động `02:00` hằng ngày đẩy lên Cloudflare R2 (`0 đ`) | Tự động tích hợp sẵn trong gói Managed DB |
| **Chi phí năm đầu (ước tính)** | **~3,7 – 5,6 triệu đ/năm** | **~9,1 – 10,4 triệu đ/năm** *(Vercel Pro)* | **~14,5 – 20,3 triệu đ/năm** |
| **Chi phí duy trì từ năm 2** | **~3,5 – 5,3 triệu đ/năm** | **~8,9 – 10,0 triệu đ/năm** | **~14,3 – 20,0 triệu đ/năm** |

*(Lưu ý về Phương án 2: Vercel có gói miễn phí Hobby, tuy nhiên theo điều khoản hãng chỉ dành cho dự án cá nhân phi thương mại; doanh nghiệp chạy chính thức cần gói Pro `20 USD/tháng` ≈ `6 triệu đ/năm`.)*

### 3.2. Chi tiết dự trù ngân sách cho Phương án 1 (Khuyến nghị)

| Hạng mục | Nhà cung cấp tham khảo | Chi phí năm 1 (ước tính) | Gia hạn từ năm 2 | Ghi chú |
| --- | --- | ---: | ---: | --- |
| **1. Tên miền chính thức** | `.vn` (vd: `hungphu.vn` hoặc `he-sinh-thai-hungphu.vn`) qua nhà đăng ký VN (iNET / Mắt Bão / PA VN) | 650.000 – 830.000 đ | 480.000 đ/năm | Tên miền `.vn` tăng độ tin cậy pháp lý doanh nghiệp VN *(nếu chọn `.com`: ~350.000 đ/năm)* |
| **2. Máy chủ VPS Việt Nam** | Vietnix / AZDIGI / Viettel IDC / FPT Cloud (**2 vCPU · 4 GB RAM · 60–80 GB NVMe**) | 3.000.000 – 4.800.000 đ | 3.000.000 – 4.800.000 đ | ~250.000 – 400.000 đ/tháng; chạy dư tải cho 10.000–30.000 lượt truy cập/tháng |
| **3. Bảo mật SSL, DNS, CDN & Chống spam** | Cloudflare Free + Let's Encrypt + Cloudflare Turnstile | 0 đ | 0 đ | Miễn phí chính hãng, HTTPS tự gia hạn |
| **4. Lưu trữ ảnh & tệp CV** | Cloudinary (gói Free: 25 credits/tháng) | 0 đ | 0 đ | Hệ thống đã tự nén ảnh sang WebP trước khi tải nên rất tiết kiệm dung lượng |
| **5. Gửi email tự động hệ thống** | Resend (gói Free: 3.000 email/tháng) | 0 đ | 0 đ | Dùng gửi email quên mật khẩu, kích hoạt nhân viên và thông báo khách liên hệ |
| **6. Kho sao lưu CSDL tách rời** | Cloudflare R2 (gói Free: 10 GB) | 0 đ | 0 đ | Lưu bản sao lưu PostgreSQL 02:00 mỗi ngày, giữ vòng đời 30 ngày |
| **TỔNG CỘNG (Hạ tầng cốt lõi)** | | **3.650.000 – 5.630.000 đ** | **3.480.000 – 5.280.000 đ** | **Bình quân chỉ ~300.000 – 470.000 đ/tháng** |

**Hạng mục tùy chọn (nếu công ty chưa có hộp thư theo tên miền, vd `info@hungphu.vn`, `tuyendung@hungphu.vn`):**
- **Zoho Mail Workplace:** ~300.000 – 400.000 đ / hộp thư / năm (tiết kiệm, ổn định).
- **Google Workspace Business Starter:** ~1.800.000 đ / hộp thư / năm (giao diện Gmail quen thuộc, kèm Google Drive 30 GB).

---

## 4. Lý do kiến nghị chọn Phương án 1 (VPS Việt Nam trọn gói)

1. **Chi phí tối ưu nhất và cố định theo năm:** tiết kiệm **50% – 70%** so với phương án Cloud quốc tế, không lo phát sinh cước vượt mức bất ngờ theo băng thông.
2. **Tối ưu tốc độ cho đúng tệp khách hàng mục tiêu:** khách chính là cư dân Khu đô thị Hưng Phú và khu vực Vĩnh Long sử dụng điện thoại; máy chủ đặt tại Việt Nam đảm bảo phản hồi tức thì, không bị ảnh hưởng mỗi đợt sự cố cáp quang biển.
3. **Thuận tiện hạch toán tài chính doanh nghiệp:** đăng ký trực tiếp nhà cung cấp uy tín trong nước, chuyển khoản công ty, xuất đầy đủ hóa đơn giá trị gia tăng (VAT) và đứng tên Công ty TNHH Đầu tư – Dịch vụ – Du lịch Hưng Phú.
4. **An toàn dữ liệu và chủ động mở rộng lâu dài:** toàn bộ dữ liệu liên hệ khách hàng và hồ sơ ứng tuyển (CV) nằm trong máy chủ riêng của công ty, có bản sao lưu tách rời mỗi đêm lúc `02:00`. Khi công ty mở rộng mảng **Du lịch & Lữ hành** hoặc tăng mạnh lượng truy cập, chỉ cần nâng cấu hình VPS (4 vCPU / 8 GB RAM) trong 15 phút mà **không phải sửa mã nguồn hay chuyển nhà cung cấp**.
5. **Tương thích hoàn hảo với kiến trúc đã xây dựng:** hỗ trợ trọn vẹn giao thức cập nhật tức thì (SSE), cookie bảo mật nội bộ CMS và lịch sao lưu tự động đã kiểm thử sẵn.

---

## 5. Lộ trình triển khai sau khi được phê duyệt

- **25/12/2026:** Demo toàn bộ Website & CMS cho Tổng Giám đốc duyệt, ghi nhận góp ý chỉnh sửa.
- **26–28/12/2026:** Mua tên miền & thuê VPS theo phương án được duyệt; cấu hình máy chủ, HTTPS, backup tự động 02:00 và xác thực email tên miền.
- **29/12/2026 – 03/01/2027:** Nhập dữ liệu thật (thông tin liên hệ chính thức, dữ liệu Nhà hàng Tiệc cưới Eco Garden, link website Khách sạn đối tác, logo vector), kiểm thử đa thiết bị iOS/Android & chỉnh sửa hoàn thiện.
- **05–06/01/2027:** Triển khai chính thức (Golive) trên tên miền công ty, bàn giao tài liệu & hướng dẫn sử dụng CMS cho phòng Kỹ thuật và Marketing.

---

## 6. Đề xuất các đầu mục cần Tổng Giám đốc phê duyệt & cung cấp

Để kịp mốc Golive **06/01/2027**, kính đề nghị Tổng Giám đốc xem xét duyệt các nội dung sau:

- [ ] **1. Phương án hạ tầng:** Phê duyệt **Phương án 1 (VPS Việt Nam trọn gói, ~3,7 – 5,6 triệu đ/năm)** *(hoặc chọn phương án khác)*.
- [ ] **2. Tên miền chính thức:** Chốt tên miền đăng ký (gợi ý: `hungphu.vn` / `kdthungphu.vn` / `hungphugroup.vn` — sẽ kiểm tra tình trạng còn trống trước khi mua).
- [ ] **3. Hộp thư doanh nghiệp:** Có đăng ký thêm email theo tên miền (`info@...`, `tuyendung@...`) hay sử dụng email hiện có.
- [ ] **4. Thông tin liên hệ chính thức (Q16):** Số Hotline văn phòng, số Zalo chính thức, Email nhận thông báo liên hệ & tuyển dụng.
- [ ] **5. Tư liệu hoàn thiện nội dung (Q4, Q8, Q12):** File logo gốc (AI/SVG/PNG nền trong), thông tin & hình ảnh **Nhà hàng Tiệc cưới Eco Garden**, và đường dẫn website **Khách sạn đối tác liên kết**.

---

*Người lập đề xuất: Bộ phận Kỹ thuật / IT dự án Website Hưng Phú*
