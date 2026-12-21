# Kế hoạch bước 9: Mockup scene

Trạng thái: **đã làm** (Linh duyệt 21/12/2026 theo cả 3 đề xuất: vẽ bằng code, không thư viện 3D, tên "Mockup studio"). PR 9.1 đến 9.3 gộp một PR. Bước cuối của v3 (`docs/ke-hoach-v3.md`).

## 1. Mục tiêu

Designer đặt thiết kế của mình vào một cảnh: màn hình điện thoại, laptop, máy tính bảng, poster trên tường, danh thiếp. Ảnh ra đẹp để đăng Dribbble, Behance, case study, App Store.

## 2. Vấn đề bản quyền và cách tránh

Mockup "ảnh thật" (chụp điện thoại trên bàn gỗ) cần ảnh nền có quyền dùng lại. Ba cách:

| Cách | Ưu | Nhược |
|---|---|---|
| A. **Vẽ thiết bị bằng code** (đề xuất) | Không lo bản quyền; sắc nét ở mọi cỡ; đổi màu máy, góc nghiêng, bóng, nền gradient tuỳ ý; nhẹ | Không giống ảnh chụp thật 100% |
| B. Ảnh nền miễn phí (Unsplash, Pexels) | Trông thật | Giấy phép cho phép dùng nhưng không cho bán lại hay gom thành bộ sưu tập tương tự; phải giữ thông tin tác giả; nặng; phải tự đo phối cảnh từng ảnh |
| C. Linh tự chụp hoặc mua ảnh | Trông thật, quyền rõ | Tốn công, tốn tiền |

Đề xuất **A**, giữ đúng tinh thần Healing Studio: chạy trong trình duyệt, nhẹ, tự do tuỳ biến. Có thể thêm C sau nếu Linh có ảnh.

## 3. Đề xuất kỹ thuật (cách A)

- **Thiết bị vẽ bằng canvas 2D**, dùng lại `drawFramed` (khung trình duyệt, điện thoại) và thêm: laptop (màn hình + đế), máy tính bảng, đồng hồ, poster có khung, danh thiếp. Mỗi thiết bị là một hàm vẽ thuần như `compose.ts`.
- **Phối cảnh**: nghiêng 3D bằng biến đổi phối cảnh thật. Canvas 2D không làm được phép chiếu phối cảnh, nên dùng **WebGL** (đã có renderer): vẽ thiết bị phẳng ra một texture, rồi dựng lên một mặt phẳng xoay quanh trục X, Y với camera phối cảnh. Khoảng 150 dòng shader và mã, không cần thư viện.
- **Ánh sáng**: bóng đổ mềm dưới thiết bị, phản chiếu mờ trên màn hình (lớp gradient trắng), nền gradient như các công cụ khác.
- **Cảnh dựng sẵn** (8 cảnh đầu): điện thoại thẳng, điện thoại nghiêng, hai điện thoại chồng nhau, laptop mở, laptop nghiêng, máy tính bảng, poster trên tường gradient, danh thiếp hai mặt.
- **Xuất** PNG, JPG, WebP tới 4K, Copy, gửi sang Showcase video (đường chuyển ảnh đã có).
- **Trang SEO** cho từng cảnh như trang mẫu (iPhone mockup, MacBook mockup, poster mockup...), các cụm từ khoá này được tìm rất nhiều.

## 4. Các PR

| PR | Việc |
|---|---|
| 9.1 | Hàm vẽ thiết bị (laptop, máy tính bảng, đồng hồ, poster, danh thiếp) và mặt phẳng phối cảnh WebGL; e2e vẽ không trống |
| 9.2 | Công cụ `/tools/mockup`: chọn cảnh, thêm 1 đến 3 ảnh, góc nghiêng, màu máy, nền, xuất |
| 9.3 | 8 trang cảnh dựng sẵn, ảnh ví dụ, vào trang tổng hợp |

## 5. Việc chờ Linh quyết

1. **Cách A (vẽ bằng code)**, không dùng ảnh chụp? Đề xuất: **có**.
2. **Không thêm thư viện 3D** (ví dụ three.js), tự viết phần phối cảnh trên WebGL có sẵn? Đề xuất: **có**, vì chỉ cần một mặt phẳng.
3. **Tên công cụ**: "Mockup studio" (đề xuất) hay tên khác.

Linh trả lời "Duyệt kế hoạch bước 9" là làm theo các đề xuất trên.
