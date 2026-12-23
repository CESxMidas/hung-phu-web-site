# Kịch bản trình bày Demo Website Hưng Phú (25/12/2026)

> **Thời lượng dự kiến:** 10 – 12 phút  
> **Đối tượng xem:** Tổng giám đốc Công ty TNHH Đầu tư – Dịch vụ – Du lịch Hưng Phú  
> **Mục tiêu buổi Demo:** Nghiệm thu giao diện công khai (Mobile & Desktop), trải nghiệm quy trình tự quản trị nội dung qua CMS (thay đổi là cập nhật lên web ngay), và chốt 5 đầu mục thông tin thật còn thiếu để chuẩn bị chạy chính thức ngày `06/01/2027`.

---

## 1. Checklist chuẩn bị trước giờ Demo 15 phút

1. **Khởi động cơ sở dữ liệu PostgreSQL (cổng `5433`):**
   ```powershell
   docker compose up -d
   docker compose ps
   ```
   *(Đảm bảo `hungphu-postgres` báo trạng thái `healthy`.)*
2. **Nạp sẵn bộ nội dung mẫu sạch (bảo toàn ảnh Cloudinary đã tải lên):**
   ```powershell
   pnpm --filter @hungphu/api prisma:seed-demo
   ```
3. **Build và chạy đồng thời 3 dịch vụ (hoặc chạy `pnpm dev` ở thư mục gốc):**
   - API: `http://localhost:4000` (kiểm tra `http://localhost:4000/health` trả về `ok`).
   - Website công khai: `http://localhost:3000/vi`.
   - Trang quản trị CMS: `http://localhost:3001/login`.
4. **Mở sẵn 2 cửa sổ trình duyệt Chrome:**
   - **Cửa sổ 1 (Khách hàng xem):** mở sẵn `http://localhost:3000/vi`, bấm `F12` bật thêm chế độ giả lập điện thoại (`390 × 844` — iPhone 14) hoặc đặt hai tab cạnh nhau để đối chiếu nhanh bản Desktop (`1280 × 800`) và Mobile.
   - **Cửa sổ 2 (Quản trị nội bộ):** đăng nhập sẵn tài khoản Quản lý (`ADMIN`) tại `http://localhost:3001/dashboard`.
5. **Chuẩn bị sẵn dữ liệu dự phòng:** ghi chú sẵn đường dẫn Google Drive/thư mục ảnh thật của công ty (nếu có) để thử thao tác tải ảnh trực tiếp nếu sếp yêu cầu.

---

## 2. Trình tự trình bày 7 bước (10 – 12 phút)

### Bước 1: Trang chủ, Đa ngôn ngữ VI/EN & Trải nghiệm Điện thoại (~2 phút)
- **Màn hình mở:** `http://localhost:3000/vi` (chế độ Mobile `390×844` trước, sau đó mở rộng Desktop `1280×800`).
- **Thao tác:**
  1. Cho sếp xem Banner trình chiếu đầu trang (tự chuyển mỗi 5 giây, có thể chuyển qua lại bằng nút/vuốt; minh họa cả 2 chế độ: ảnh chụp kèm chữ CMS và poster thiết kế sẵn).
  2. Cuộn xuống xem 4 đơn vị **Hệ sinh thái Hưng Phú** xếp gọn 1 hàng 4 cột trên máy tính và xếp dọc mượt mà trên điện thoại.
  3. Bấm nút **EN** trên thanh đầu trang để chuyển sang `/en`, rồi bấm **VI** quay lại — mọi mục đều có đầy đủ tiếng Anh tự nhiên.
  4. Mở Menu Mobile ở góc phải trên để xem ngăn kéo menu trượt từ phải sang trái mượt mà; kéo xuống chân trang xem **Footer 4 cột**, thông tin pháp lý **MSDN `1301037083`** và **Nút Zalo nổi** góc phải dưới.
- **Điểm nhấn nói với sếp:**
  > *"Website thiết kế ưu tiên cư dân khu đô thị xem trên điện thoại là chính (nút bấm rộng dễ chạm, không tràn ngang), đồng thời hỗ trợ đầy đủ song ngữ Việt – Anh chỉ với một lần bấm."*

### Bước 2: Trang Giới thiệu & Bản đồ chỉ đường (`/vi/gioi-thieu`) (~1,5 phút)
- **Màn hình mở:** bấm mục **Giới thiệu** (vị trí thứ 2 trên thanh menu).
- **Thao tác:**
  1. Điểm qua phần câu chuyện Khu đô thị Hưng Phú (`11,25 ha`), 4 chỉ số nổi bật và phần **Tầm nhìn – Sứ mệnh – Giá trị vận hành**.
  2. Chỉ rõ phần **Định hướng mở rộng**: tách bạch rõ **Khách sạn đối tác** (đang hoạt động, có website riêng đặt liên kết) và mảng **Du lịch & Lữ hành** (kế hoạch mở rộng sắp tới).
  3. Xuống khối thông tin pháp lý doanh nghiệp, giờ làm việc văn phòng (`08:00 – 17:00`), và bấm nút **Tải bản đồ tương tác** để mở Google Maps ngay trong khung mà không làm chậm tốc độ tải trang ban đầu.
- **Điểm nhấn nói với sếp:**
  > *"Bản đồ chỉ tải khi khách bấm xem hoặc kéo tới nên trang mở rất nhanh trên 4G, đồng thời hiển thị đầy đủ thông tin đăng ký doanh nghiệp để tăng uy tín với đối tác."*

### Bước 3: Hệ sinh thái 4 đơn vị & Chi tiết từng cơ sở (`/vi/he-sinh-thai`) (~2 phút)
- **Màn hình mở:** bấm mục **Hệ sinh thái** -> mở chi tiết **Cà phê Lomora** (`/vi/he-sinh-thai/lomora-coffee`), sau đó ghé **Siêu thị EcoMax** và **Nhà hàng Tiệc cưới Eco Garden**.
- **Thao tác:**
  1. Trên **Cà phê Lomora**, bấm xem số điện thoại riêng (`0823 689 369` có thể chạm để gọi trực tiếp trên điện thoại), giờ hoạt động (`08:00 – 22:00 hằng ngày`), địa chỉ cụ thể và bài viết liên quan bên dưới.
  2. Trên **Siêu thị EcoMax Hưng Phú**, trượt xem **Thư viện nhiều hình ảnh thực tế** và bấm phóng to ảnh.
  3. Mở **Nhà hàng Tiệc cưới Eco Garden** để sếp thấy khi chưa có số điện thoại/gói tiệc chính thức, hệ thống tự hiển thị nhãn **Đang cập nhật** gọn gàng, tuyệt đối không bịa dữ liệu.
- **Điểm nhấn nói với sếp:**
  > *"Mỗi đơn vị có số điện thoại, giờ mở cửa và địa chỉ riêng biệt; khách bấm vào là gọi được ngay mà không cần đi tìm số."*

### Bước 4: Tin tức, Tìm kiếm & Lọc theo đơn vị (`/vi/tin-tuc`) (~1 phút)
- **Màn hình mở:** bấm mục **Tin tức**.
- **Thao tác:**
  1. Gõ từ khóa `"Lomora"` vào ô tìm kiếm để thấy kết quả lọc tức thì, sau đó bấm nút lọc nhanh theo **Siêu thị EcoMax** hoặc **Gà rán Five Star**.
  2. Mở 1 bài viết chi tiết để xem bố cục đọc tin gọn gàng và nút quay lại.

### Bước 5: Form Liên hệ & Chống spam (`/vi/lien-he`) (~1,5 phút)
- **Màn hình mở:** bấm mục **Liên hệ**.
- **Thao tác:**
  1. Thử điền thông tin nhưng **bỏ trống ô tích đồng ý thu thập dữ liệu** rồi bấm Gửi → hệ thống chặn lại và nhắc tích đồng ý (đúng quy định bảo vệ dữ liệu).
  2. Tích chọn đồng ý, gửi liên hệ thành công.
  3. Nhắc nhẹ về **Banner Cookie** ở góc dưới màn hình trong lần truy cập đầu.

### Bước 6: Trình diễn Trang Quản trị CMS & Đồng bộ tức thì (`http://localhost:3001`) (~2,5 phút)
- **Màn hình mở:** chuyển sang cửa sổ CMS Admin (`/dashboard`).
- **Thao tác:**
  1. Giới thiệu nhanh bảng **Tổng quan KPI** (Banner, Hệ sinh thái, Bài viết, Liên hệ mới) và phân quyền 2 vai trò (**Quản lý** duyệt nội dung, **Nhân viên** nhập liệu).
  2. Vào **Liên hệ (`/contacts`)**: chỉ cho sếp thấy yêu cầu liên hệ vừa gửi ở Bước 5 đã nằm ngay trên đầu danh sách, nhân viên có thể đánh dấu **Đã xử lý**.
  3. Vào **Bài viết (`/posts`)**: mở bài viết mẫu đang ở trạng thái **Chờ duyệt** (*Định hướng phát triển Du lịch – Lữ hành Hưng Phú*), bấm nút **Duyệt xuất bản** → quay ngay sang tab Website công khai (`/vi/tin-tuc`) cho sếp thấy bài viết tự động xuất hiện ngay lập tức mà **không cần gọi bộ phận lập trình**.
  4. Mở nhanh `/banners` (xem chế độ Preview PC ↔ Mobile) và `/about` (nút **Xem trên Web**) để minh họa nhân viên có thể tự đổi hình ảnh, câu chữ mọi lúc.

### Bước 7: Kết quả kỹ thuật & Chốt 5 đầu mục cho ngày Golive 06/01/2027 (~1,5 phút)
- **Trình bày ngắn gọn cho sếp các chỉ số đạt được (không dùng thuật ngữ sâu):**
  - Hệ thống đã vượt qua **100/100 bài kiểm tra tự động phía máy chủ** và **10/10 kịch bản kiểm tra trình duyệt thực tế** (từ đặt tiệc/liên hệ đến hiển thị điện thoại 360px).
  - Điểm kiểm tra hiệu năng & chất lượng của Google (**Lighthouse** trên bản chạy thử):
    - **Máy tính (Desktop):** đạt tuyệt đối **100/100** ở cả 4 tiêu chí (Tốc độ, Trợ năng, Thực hành chuẩn, SEO), trang hiển thị trong `0,2 – 0,4 giây`.
    - **Điện thoại (Mobile):** Tốc độ đạt **91 – 96/100** (tiêu chí nghiệm thu `>= 90`), các tiêu chí Trợ năng – Chuẩn mực – SEO đạt **100/100**, hoàn toàn **không xô lệch khung hình (`CLS = 0`)**.
- **5 đầu mục xin ý kiến sếp chốt trước khi Golive (`06/01/2027`):**
  1. **Logo gốc vector (`Q4`):** File `.ai` / `.svg` / `.png` nền trong suốt bàn tay đỡ cây dừa (nếu có) để logo sắc nét nhất trên mọi nền.
  2. **Nội dung & hình ảnh Tiệc cưới Eco Garden (`Q8`):** Số điện thoại tư vấn đặt tiệc, quy mô sảnh, thực đơn/hình ảnh thực tế.
  3. **Liên kết Website Khách sạn đối tác (`Q12`):** Địa chỉ web chính thức của khách sạn để gắn nút liên kết ở Trang Giới thiệu & Chân trang.
  4. **Tên miền & Hosting chính thức (`Q13`):** Tên miền công ty chọn (ví dụ `hungphu...vn`) và tài khoản triển khai đứng tên công ty.
  5. **Hotline, Số Zalo & Email công ty chính thức (`Q16`):** Để nhập trực tiếp vào mục **Cài đặt (`/settings`)** thay thế thông báo `Đang cập nhật` hiện tại.

---

## 3. Lưu ý môi trường khi trình diễn

- Tại thời điểm 23/12/2026, bản xem trước `https://hung-phu-web-site.vercel.app` chỉ chạy phần giao diện `apps/web`; nếu `NEXT_PUBLIC_API_URL` trên Vercel chưa trỏ về một máy chủ API + PostgreSQL công khai thì dữ liệu động (`/brands`, `/posts`, `/banners`) sẽ dùng trạng thái dự phòng.
- Do đó, buổi **Demo ngày 25/12/2026** nên trình diễn trực tiếp trên máy local đã kết nối đầy đủ PostgreSQL + API + Web + Admin (hoặc cấu hình máy chủ staging trước giờ demo) để sếp thấy trọn vẹn luồng **duyệt bài trên CMS → Website tự cập nhật tức thì**.
