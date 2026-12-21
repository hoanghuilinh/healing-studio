# Healing Studio

Trình tạo gradient miễn phí, mã nguồn mở (MIT). 34 kiểu vẽ bằng WebGL, xuất PNG, CSS và video.

Bản dựng lại toàn bộ trình tạo gradient (thay cho Gradient Builder cũ), theo phản hồi của khách hàng:
bỏ chức năng Text và Image, làm lại cách phân loại kiểu cho dễ hiểu.

## Chạy thử

```bash
npm install
npm run dev
```

Build bản production: `npm run build`, chạy thử bản build: `npm start`.

Kiểm tra tự động (Playwright, chạy trên bản build): `npm run build && npm run test:e2e`. Lần đầu trên máy mới cần `npx playwright install chromium`.

Các trang: Studio (mặc định), `#gallery`, `#palettes`. Saved mở thành ngăn kéo, What's new thành popover cạnh logo.

## Thay đổi so với bản cũ

| Bản cũ | Bản mới | Lý do |
|---|---|---|
| 3 tab Design / Text / Image | Một bảng duy nhất | Khách hàng không dùng Text và Image |
| 2 tầng phân loại: Popular, Pro, Fields, Strips, Objects, Scenes, rồi mới tới kiểu | 1 tầng: lưới ảnh xem trước của từng kiểu, lọc nhanh bằng All / Soft / Lines / Shapes / Scenes | Người dùng chọn bằng mắt, không phải đoán tên nhóm |
| Gói Pro khoá một số kiểu và cỡ xuất | Miễn phí toàn bộ, mã nguồn mở MIT | Dự án chuyển sang miễn phí |
| "Popular" trùng lặp với các nhóm khác | Bỏ | Trùng lặp gây rối |
| Tên nhóm khó hiểu (Fields, Strips, Objects, Scenes) | Soft (mềm, mờ), Lines (dải, sọc), Shapes (hình, ô), Scenes (phong cảnh) | Từ thông dụng, mô tả đúng cái nhìn thấy |
| Thứ tự bảng không theo luồng làm việc | 3 bước đánh số: 1 Style, 2 Colours, 3 Adjust | Đi từ trên xuống là xong một gradient |
| Hộp "Pick up where you left off?" che canvas | Tự khôi phục bản nháp, không hỏi | Bớt một quyết định thừa |
| Nhãn màu luôn hiện, che canvas | Nhãn chỉ hiện khi rê chuột hoặc kéo vòng | Canvas sạch hơn |
| Thanh dải màu hiện với mọi kiểu | Kiểu dạng trường màu dùng vòng trên canvas; kiểu dạng dải dùng thanh dải | Mỗi kiểu chỉ có một cách đặt màu, không nhầm |

## Cấu trúc

```
src/
  data/styles.ts      34 kiểu: tên, nhóm, cách đặt màu, thanh trượt
  data/palettes.ts    12 bộ màu có sẵn kèm tên màu
  engine/shader.ts    Phần chung + một đoạn GLSL cho mỗi kiểu; mỗi kiểu dịch thành chương trình riêng khi cần. Trộn màu trong OKLab
  engine/renderer.ts  Vẽ lên canvas, xuất PNG, ảnh thu nhỏ
  engine/css.ts       Xuất CSS (chính xác cho Linear, Radial, Conic; gần đúng cho kiểu khác)
  state/design.ts     Dữ liệu thiết kế, bản nháp, mục đã lưu, link chia sẻ
  data/gallery.ts     24 mẫu dựng sẵn cho trang Gallery
  data/changelog.ts   Nội dung trang What's new (thêm bản mới lên đầu)
  components/         Giao diện (Studio, Gallery, Palettes, Saved)
  sprite.ts           Icon từ bộ [HL] Icons
```

### Thêm một kiểu mới

1. Thêm id vào `StyleId` và một mục vào `STYLES` trong `src/data/styles.ts`.
2. Thêm đoạn GLSL cùng id vào `BODIES` trong `src/engine/shader.ts`; đoạn này gán màu OKLab cho `c`. Các thanh trượt đến shader qua `u_p.x`, `u_p.y`, `u_p.z`, `u_p.w` (giá trị 0..1). TypeScript báo lỗi nếu thiếu một trong hai.

## Đưa lên hosting

Từ v2 app chạy trên Next.js.

Bản chính thức chạy trên **Vercel**: mỗi lần đẩy lên `main` tự deploy, mỗi PR có bản preview. Vercel tự nhận Next.js (`vercel.json` ghi rõ), tự điền tên miền vào thẻ ảnh chia sẻ (`og:image`) và bật đếm lượt xem (Vercel Web Analytics, không cookie).

Muốn tự host ở nơi khác:

- **Netlify:** kết nối repo, Netlify tự nhận Next.js.
- **Server riêng:** `npm ci && npm run build && npm start` (Node 20 trở lên). Đặt trong thư mục con như `feralui.dev/gradients` cần thêm `basePath` vào `next.config.ts`.

Ngoài Vercel, đặt biến `SITE_URL` (ví dụ `SITE_URL=https://example.com npm run build`) để ảnh xem trước khi chia sẻ link có đường dẫn đầy đủ.

GitHub Actions (`.github/workflows/ci.yml`) build lại mỗi lần đẩy code, để biết sớm nếu có lỗi.

## Việc còn lại

- Video xuất ra WebM (MP4 trên Safari) bằng MediaRecorder và được ghi theo thời gian thực, nên máy yếu có thể ít khung hình hơn.

## Giấy phép

MIT. Xem [LICENSE](LICENSE).
