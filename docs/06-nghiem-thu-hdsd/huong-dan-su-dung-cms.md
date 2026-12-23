# Hướng dẫn sử dụng Hệ thống Quản trị Nội dung (Hưng Phú CMS)

> Tài liệu hướng dẫn dành cho bộ phận Quản lý và Nhân viên vận hành website Công ty TNHH Đầu tư – Dịch vụ – Du lịch Hưng Phú.

---

## Mở đầu: Cách truy cập & nguyên tắc chung

- **Địa chỉ truy cập:**
  - Môi trường thử nghiệm nội bộ: `http://localhost:3001` (hoặc tên miền quản trị được bàn giao khi chạy chính thức).
- **Thiết bị sử dụng:** Trang quản trị được thiết kế dành riêng cho **máy tính bàn hoặc laptop** (chiều rộng màn hình từ `1024px` trở lên) để thao tác bảng biểu, soạn bài song ngữ và duyệt nội dung thuận tiện. Nếu mở trên điện thoại hoặc máy tính bảng màn hình nhỏ, hệ thống sẽ tự hiển thị màn hình nhắc chuyển sang máy tính.
- **Đồng bộ tự động lên Website công khai:** Mọi thay đổi ở mục **Banner**, **Hệ sinh thái**, **Tin tức** (khi xuất bản), **Trang Giới thiệu** và **Cài đặt thông tin** đều được đẩy tức thì lên trang web dành cho khách hàng ngay sau khi bấm lưu — không cần thao tác lại hay chờ khởi động lại hệ thống.
- **Quy tắc song ngữ:** Website phục vụ cả tiếng Việt (`/vi`) và tiếng Anh (`/en`), vì vậy khi tạo mới Banner, Hệ sinh thái, Bài viết hoặc sửa Trang Giới thiệu cần điền đầy đủ cả hai ngôn ngữ.

---

## Phần 1: Tài khoản & Bảo mật

### 1.1. Đăng nhập (`/login`)
1. Nhập **Email** và **Mật khẩu** được cấp.
2. Có thể tích chọn **Ghi nhớ email** để lần sau không cần nhập lại email (hệ thống không lưu mật khẩu trên trình duyệt).
3. Nếu đăng nhập sai quá 5 lần liên tiếp trong vòng 15 phút, tài khoản/địa chỉ mạng sẽ tạm khóa đăng nhập 15 phút để đảm bảo an toàn.

### 1.2. Kích hoạt tài khoản nhân viên mới (`/activate`) & Hoàn thiện hồ sơ (`/onboarding`)
1. Khi Quản lý tạo tài khoản nhân viên mới, hệ thống gửi liên kết kích hoạt qua email (hoặc Quản lý gửi trực tiếp liên kết kích hoạt cho nhân viên trong giai đoạn chạy thử). Liên kết này có **hiệu lực trong 48 giờ**.
2. Nhân viên mở liên kết kích hoạt, đặt **Mật khẩu mới** đạt đủ **4 tiêu chí**:
   - Tối thiểu 10 ký tự.
   - Có ít nhất 1 chữ hoa (`A–Z`).
   - Có ít nhất 1 chữ thường (`a–z`).
   - Có ít nhất 1 chữ số (`0–9`) và 1 ký tự đặc biệt (ví dụ `@`, `#`, `!`, `$`...).
3. Sau khi kích hoạt thành công, trình duyệt tự xóa phiên cũ (nếu có) và đưa về trang Đăng nhập với email đã điền sẵn.
4. Ở lần đăng nhập đầu tiên, nhân viên (`Nhân viên / EDITOR`) sẽ đi qua màn hình **Hoàn thiện hồ sơ**: nhập **Họ và tên**, tải **Ảnh đại diện**, điền **Số điện thoại** và **Ngày sinh**, sau đó bấm **Hoàn tất & vào hệ thống**. (Nếu đăng nhập nhầm tài khoản, có nút **Đăng xuất** ngay góc trên bên phải).

### 1.3. Quên mật khẩu (`/forgot-password`) & Đặt lại mật khẩu (`/reset-password`)
- Tại màn hình Đăng nhập, bấm **Quên mật khẩu?**, nhập email tài khoản quản trị để nhận liên kết đặt lại mật khẩu (hiệu lực **15 phút**).
- Sau khi đặt lại mật khẩu mới, toàn bộ các phiên đăng nhập cũ trên những thiết bị khác sẽ tự động bị đăng xuất.

### 1.4. Hồ sơ cá nhân (`/profile`) & Đổi mật khẩu (`/change-password`)
- Bấm vào tên tài khoản ở góc trên bên phải màn hình để mở nhanh **Hồ sơ cá nhân**, **Đổi mật khẩu**, hoặc **Đăng xuất**.
- Khi đổi mật khẩu thành công, trình duyệt hiện tại vẫn tiếp tục làm việc bình thường, đồng thời mọi phiên cũ trên thiết bị khác bị vô hiệu hóa ngay.

---

## Phần 2: Phân quyền 2 vai trò (`Quản lý` và `Nhân viên`)

Hệ thống chia gọn thành 2 nhóm quyền rõ ràng:

| Chức năng trong CMS | Quản lý (`ADMIN`) | Nhân viên (`EDITOR`) |
| --- | :---: | :---: |
| Xem Tổng quan (`/dashboard`) | Đầy đủ (kèm số nhân sự & bài chờ duyệt) | Đầy đủ số liệu nội dung & bài viết của mình |
| Chỉnh sửa Trang Giới thiệu (`/about`) | Có | Có |
| Quản lý Banner Trang chủ (`/banners`) | Có | Có |
| Quản lý Hệ sinh thái (`/ecosystems`) | Có | Có |
| Tạo, sửa & gửi duyệt Bài viết (`/posts`) | Có | Có |
| Duyệt xuất bản, từ chối, gỡ bài, khôi phục phiên bản | **Có** | Không (chỉ gửi chờ duyệt) |
| Xem & cập nhật trạng thái Liên hệ (`/contacts`) | Có | Có |
| Xóa bản ghi Liên hệ | **Có** | Không |
| Cài đặt thông tin & Pháp lý ĐKDN (`/settings`) | **Có** | Không (ẩn trên menu) |
| Quản lý tài khoản Nhân viên (`/users`) | **Có** | Không (ẩn trên menu) |

---

## Phần 3: Quản lý Banner Trang chủ (`/banners`)

Mục này quản lý dải hình ảnh trình chiếu lớn ở đầu Trang chủ (`/vi` và `/en`).

### 3.1. Phân biệt 2 chế độ hiển thị Banner
1. **`Ảnh + Chữ CMS` (`IMAGE_WITH_OVERLAY`):**
   - Dùng khi ảnh nền là ảnh chụp không gian, tòa nhà, món ăn chưa có chữ thiết kế sẵn.
   - Hệ thống tự phủ lớp màu xanh ngọc bích đậm để chữ trắng phía trên luôn rõ nét, đồng thời hiển thị **nhãn nhỏ (Badge)**, **Tiêu đề**, **Mô tả ngắn** và tối đa **2 nút bấm** (trên điện thoại tự thu gọn còn 1 nút chính để gọn màn hình).
2. **`Poster có sẵn chữ` (`IMAGE_ONLY`):**
   - Dùng khi bộ phận Thiết kế đã làm sẵn file poster có chữ khuyến mãi/sự kiện hoàn chỉnh.
   - Không chồng chữ hay lớp phủ lên poster; có thể gắn đường dẫn để khách bấm trực tiếp vào ảnh poster chuyển sang trang chi tiết.

### 3.2. Quy chuẩn kích thước ảnh & vùng an toàn
- **Ảnh máy tính (Desktop):** Khuyên dùng tỉ lệ ngang `16:9` (ví dụ `1920 × 1080 px`).
- **Ảnh điện thoại (Mobile — tùy chọn riêng):** Nếu poster nhiều chữ, nên tải thêm phiên bản tỉ lệ `4:3` (`1200 × 900 px`) và đặt phần chữ quan trọng trong **80% vùng giữa ảnh** để không bị mép trên/dưới che mất khi xem trên điện thoại.
- **Đường dẫn nút bấm nội bộ:** Khi nhập đường dẫn nội bộ (ví dụ `/vi/he-sinh-thai` hoặc `/vi/lien-he`), khi khách chuyển sang tiếng Anh trên web, hệ thống tự ánh xạ đúng sang trang tiếng Anh tương ứng (`/en/ecosystems`, `/en/contact`).

### 3.3. Hẹn lịch sự kiện & sắp xếp thứ tự
- Có thể đặt **Thời gian bắt đầu** và **Thời gian kết thúc** theo **giờ Việt Nam (`UTC+7`)**. Ngoài khoảng thời gian này, banner tự ẩn khỏi Website công khai.
- Dùng khung **Xem trước (Live Preview)** ngay trong form để kiểm tra giao diện **PC** ↔ **Mobile** trước khi lưu.
- Trên danh sách `/banners`, dùng nút bật/tắt nhanh trạng thái hiển thị hoặc mũi tên lên/xuống để đổi thứ tự xuất hiện trên Trang chủ.

---

## Phần 4: Quản lý Hệ sinh thái (`/ecosystems`)

Quản lý các đơn vị kinh doanh thành viên (ví dụ: Cà phê Lomora, Siêu thị EcoMax Hưng Phú, Gà rán Five Star, Nhà hàng Tiệc cưới Eco Garden).

1. **Thêm mới hoặc Chỉnh sửa:**
   - Khi tạo đơn vị mới, hệ thống tự động đặt đơn vị lên **vị trí đầu tiên** trong danh sách; có thể sắp xếp lại thứ tự bằng nút mũi tên trên bảng `/ecosystems`.
   - Đường dẫn URL công khai (ví dụ `/vi/he-sinh-thai/lomora-coffee` và `/en/ecosystems/lomora-coffee`) được **tạo tự động** theo tên tiếng Việt và hiển thị ngay bên dưới để kiểm tra.
2. **Tải ảnh bìa & Thư viện ảnh (tối đa 10 ảnh con):**
   - Chọn ảnh từ máy tính: trình duyệt tự động thu gọn kích thước và nén sang định dạng WebP trước khi tải lên giúp thao tác nhanh, nhẹ.
   - Ở mục **Thư viện ảnh**, có thể chọn **cùng lúc nhiều ảnh** (tối đa 10 ảnh), thanh tiến độ sẽ báo rõ từng ảnh đang tải.
3. **Thông tin chi nhánh riêng từng đơn vị:**
   - Điền **Số điện thoại liên hệ** (nếu có nhiều số, ngăn cách bằng dấu `/`; trên web sẽ tự tạo nút bấm gọi nhanh `tel:` cho từng số), **Giờ mở cửa** (song ngữ, ví dụ `08:00 – 22:00 hằng ngày`) và **Địa chỉ chi nhánh**.
   - Nếu đơn vị chưa chốt số điện thoại (ví dụ mảng đang chuẩn bị khai trương) và để trống ô SĐT, website tự hiển thị nhãn **Đang cập nhật**.
4. **Hẹn lịch & Xóa mềm:** Có thể hẹn ngày giờ bắt đầu hiển thị (`UTC+7`). Thao tác xóa chỉ đưa đơn vị vào trạng thái ẩn an toàn, không làm mất liên kết dữ liệu lịch sử.

---

## Phần 5: Quản lý Tin tức & Quy trình duyệt bài (`/posts`)

Website vận hành quy trình kiểm duyệt nội dung chặt chẽ giữa Nhân viên và Quản lý:

1. **Các trạng thái bài viết:**
   - **Nháp (`DRAFT`):** Chỉ hiển thị trong CMS để soạn thảo.
   - **Chờ duyệt (`PENDING_REVIEW`):** Nhân viên bấm **Gửi duyệt** sau khi viết xong để Quản lý kiểm tra.
   - **Từ chối (`REJECTED`):** Quản lý từ chối và ghi rõ **Lý do cần chỉnh sửa** để nhân viên sửa lại rồi gửi duyệt tiếp.
   - **Đã xuất bản (`PUBLISHED`):** Hiển thị công khai trên mục Tin tức (`/vi/tin-tuc`, `/en/news`) và trang chi tiết Hệ sinh thái gắn kèm (nếu chọn đơn vị). Có thể đặt **Lịch xuất bản** trong tương lai theo giờ Việt Nam (`UTC+7`).
2. **Cơ chế sửa bài đã xuất bản (Bản nháp song song):**
   - Khi bài viết đang hiển thị ngoài trang web (`PUBLISHED`), nếu nhân viên hoặc quản lý vào chỉnh sửa, bản sửa đổi sẽ lưu thành **Bản nháp song song** — **nội dung đang hiển thị cho khách vẫn giữ nguyên vẹn**, không bị lỗi hay gián đoạn khi chưa duyệt xong.
   - Quản lý mở bài có nhãn **Có bản nháp chờ duyệt**, bấm **Xem khác biệt (Diff)** để đối chiếu chi tiết từng đoạn cũ – mới giữa hai ngôn ngữ trước khi bấm **Duyệt cập nhật**.
3. **Lịch sử chỉnh sửa & Khôi phục phiên bản:**
   - Mọi thao tác tạo, sửa, duyệt, từ chối, gỡ bài đều được lưu lại trong tab **Lịch sử chỉnh sửa**.
   - **Quản lý (`ADMIN`)** có thể xem nội dung tại một mốc thời gian cũ và bấm **Khôi phục phiên bản** khi cần quay lại bản trước.

---

## Phần 6: Trang Giới thiệu, Liên hệ, Cài đặt & Nhân viên

### 6.1. Trang Giới thiệu (`/about`)
- Cho phép cả Quản lý và Nhân viên cập nhật toàn bộ nội dung song ngữ trên trang `/vi/gioi-thieu` và `/en/about`: ảnh nền đầu trang, câu chuyện Khu đô thị Hưng Phú, ảnh Tòa nhà thương mại, **Chỉ số nổi bật** (1–4 ô), **Tầm nhìn – Sứ mệnh – Giá trị vận hành** (1–6 mục) và **Định hướng mở rộng** (0–4 mục, phân biệt rõ Khách sạn đối tác đang hoạt động và mảng Du lịch – Lữ hành sắp mở rộng).
- Có nút **Xem trên Web** ở góc trên phải để kiểm tra ngay kết quả hiển thị thực tế.

### 6.2. Liên hệ khách hàng (`/contacts`)
- Tổng hợp mọi yêu cầu khách hàng gửi từ trang Liên hệ công khai. Có bộ lọc theo trạng thái và ô tìm kiếm nhanh.
- Các trạng thái:
  - **Mới (`NEW`):** Khách vừa gửi, hệ thống đã lưu DB và gửi email thông báo thành công.
  - **Lỗi gửi mail (`EMAIL_FAILED`):** Yêu cầu của khách vẫn được lưu an toàn trong hệ thống dù email tạm lỗi; bấm nút **Gửi lại email** ngay trên dòng đó khi hộp thư sẵn sàng.
  - **Đã xử lý (`PROCESSED`):** Đánh dấu sau khi nhân viên đã liên hệ hỗ trợ khách xong.
- Chỉ Quản lý mới có quyền xóa bản ghi liên hệ.

### 6.3. Cài đặt thông tin & Pháp lý ĐKDN (`/settings` — chỉ Quản lý)
- Nơi cấu hình tập trung toàn bộ thông tin liên hệ hiển thị ở **Footer**, **Trang Liên hệ**, **Trang Giới thiệu** và **Nút Zalo nổi**:
  - **Hotline**, **Số Zalo**, **Email công ty**, **Giờ làm việc văn phòng** (ví dụ `08:00 – 17:00 (Thứ Hai – Thứ Bảy)`), **Địa chỉ văn phòng**, **Đường dẫn Google Maps**, **Fanpage Facebook**, **Website Khách sạn đối tác**.
  - **Khối Thông tin pháp lý ĐKDN:** Mã số doanh nghiệp / MST (`1301037083`), thông tin Giấy chứng nhận đăng ký doanh nghiệp và địa chỉ trụ sở đăng ký kinh doanh.
- Lưu ý: Khi Hotline hoặc Zalo vẫn là số giữ chỗ dạng `0xxx xxx xxx`, trang công khai tự động ẩn số giả và hiển thị **Đang cập nhật** (nút Zalo nổi sẽ dẫn về trang Liên hệ thay vì mở `zalo.me` sai số).

### 6.4. Quản lý Nhân viên (`/users` — chỉ Quản lý)
- Bấm **Thêm nhân viên**, nhập Họ tên, Email và chọn vai trò (`Nhân viên` hoặc `Quản lý`) — không cần tự đặt mật khẩu hộ nhân viên.
- Nếu nhân viên làm mất hoặc hết hạn link kích hoạt (48h), bấm **Gửi lại lời mời** trên dòng nhân viên tương ứng.
- Dùng nút **Khóa / Mở khóa** để tạm dừng quyền truy cập khi nhân viên nghỉ việc (hệ thống tự chặn việc tự khóa chính mình hoặc khóa/hạ quyền Quản lý cuối cùng, và không xóa cứng để giữ nguyên tác giả trên các bài viết lịch sử).

---

## Phần 7: Xử lý nhanh các tình huống thường gặp

| Tình huống | Cách xử lý nhanh |
| --- | --- |
| Nhân viên quên mật khẩu | Tại trang `/login`, bấm **Quên mật khẩu?**, nhập đúng email đang hoạt động để nhận liên kết đặt lại (hiệu lực 15 phút). |
| Link kích hoạt tài khoản mới bị hết hạn (sau 48h) hoặc thất lạc | Nhờ Quản lý vào mục **Quản lý nhân viên (`/users`)**, tìm đúng dòng nhân viên và bấm **Gửi lại lời mời**. |
| Mở link kích hoạt trên cùng trình duyệt của Quản lý bị nhảy vào nhầm tài khoản Quản lý | Từ bản cập nhật 22/12, hệ thống tự xóa phiên cũ ngay khi kích hoạt; nếu vẫn thấy email cũ hiện sẵn, hãy bấm **Đăng xuất** ở góc trên phải rồi đăng nhập lại bằng email nhân viên mới. |
| Hệ thống báo lỗi khi tải ảnh lên (quá dung lượng hoặc chưa kết nối Cloudinary) | Dùng ảnh rõ nét dưới `10 MB` (trình duyệt tự nén thêm về WebP). Nếu dịch vụ ảnh tạm gián đoạn, bấm **Nhập URL ảnh thủ công** để dán liên kết ảnh dự phòng. |
| Bấm Lưu bài viết / Hệ sinh thái nhưng hệ thống báo thiếu thông tin | Kiểm tra lại cả hai tab/cột **Tiếng Việt** và **Tiếng Anh** (tiêu đề, mô tả, nội dung) — không được để trống một trong hai ngôn ngữ. |
