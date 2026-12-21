# Kế hoạch v2: rà soát UX/UI và làm lại trên Next.js, Tailwind, shadcn

Trạng thái: **đã duyệt hướng đi (11/12)**, chờ Linh duyệt mockup rồi mới code. Gộp luôn `docs/ke-hoach-seo.md`.

Mockup (desktop và điện thoại, sáng và tối, hộp Export): https://claude.ai/artifact/2tANU3KAued33hvJTcSjzW

Đã chốt theo đề xuất: đổi sang Next.js 16, Tailwind 4, shadcn (preset `b27MIq36`, icon HL); vàng chỉ cho nút chính và công tắc bật; bố cục 3 cột; làm mockup trước. SEO tạm chốt (Linh đổi được trước bước 5): trang tiếng Anh, đường dẫn `/gradients/mesh-gradient`, chạy ở gốc tên miền (không `basePath`), dùng tên miền Vercel cho tới khi có tên miền riêng.

## 1. Trả lời nhanh

**Đã dùng shadcn, Tailwind chưa?** Chưa. Toàn bộ giao diện là CSS thuần với biến (`src/styles.css`), component tự viết. Không có token theo chuẩn shadcn.

**Vì sao Vite mà không Next.js?** Lúc dựng bản 1.0, app chạy hoàn toàn ở trình duyệt (WebGL), không cần server, không cần SEO, và phải chạy được trong thư mục con `feralui.dev/gradients`. Vite là cách gọn nhất cho việc đó. Khi ấy tôi chưa có file HANDOFF của Healing Icons (Next 16, Tailwind 4, shadcn). Giờ có thêm 3 lý do đổi: cần trang SEO cho từng kiểu, đã host trên Vercel, và một stack chung cho các dự án của Linh. Nên đổi.

## 2. Preset shadcn `b27MIq36`

Đọc từ trang create: Style **Rhea**, thư viện **Base UI**, Base color **Neutral**, Theme **Yellow** (`--primary: oklch(0.852 0.199 91.936)`), font chữ và tiêu đề **Inter**, Radius **Default** (`0.625rem`), Menu **Default / Solid**, Menu accent **Subtle**, Icon **Lucide**.

Áp dụng: giữ tất cả, trừ icon. Preset chọn Lucide; dự án bắt buộc [HL] Icons, nên mọi chỗ component shadcn gọi `lucide-react` (dấu X của Dialog, mũi tên Select, dấu tick Checkbox...) đổi sang `<Icon>` của HL, gỡ `lucide-react` khỏi `package.json`, thêm kiểm tra vào CI.

Lưu ý màu vàng: app chỉnh màu nên nền và khung phải trung tính để mắt không bị lệch màu. Vàng chỉ dùng cho **một** nút chính mỗi màn hình (Export) và trạng thái chọn; còn lại là Neutral.

## 3. Rà soát UX/UI bản hiện tại

Mức: **Cao** ảnh hưởng việc chính; **Vừa** gây chậm hoặc khó hiểu; **Thấp** đánh bóng.

### Bố cục và luồng

| # | Vấn đề | Mức | Đề xuất |
|---|---|---|---|
| 1 | Cột trái là một dải cuộn dài: 34 ảnh kiểu đẩy mục Colours và Adjust xuống dưới khoảng 1500px (desktop) và 2500px (điện thoại). Việc làm nhiều nhất (chỉnh màu, thanh trượt) bị chôn | Cao | Bố cục editor 3 cột: trái chọn kiểu, giữa canvas, phải Inspector (Colours, Adjust, Effects) luôn hiện. Không phải cuộn qua kiểu để chỉnh màu |
| 2 | Điện thoại: canvas cuộn mất khi xuống chỉnh, không vừa xem vừa chỉnh được | Cao | Canvas dính trên cùng (khoảng 40% màn hình), bên dưới là sheet có 3 tab Style / Colours / Adjust, vuốt lên để mở rộng |
| 3 | Chưa thấy chuyển động là tính năng chính: nút Moving nằm trong panel | Vừa | Thanh điều khiển nổi trên canvas: Play/Pause, tốc độ, tỉ lệ khung (16:9, 1:1, 9:16, tự do), toàn màn hình |
| 4 | Thanh điều hướng 5 mục ngang hàng; Saved và What's new là phụ | Vừa | Nav chính: Studio, Gallery, Palettes. Saved thành ngăn kéo (Sheet) ngay trong Studio. What's new thành chấm báo cạnh logo, mở Popover |
| 5 | Export là menu 14 mục, dài, phải tự lật hướng trên điện thoại | Vừa | Export thành Dialog có tab Image / Video / CSS: chọn cỡ, định dạng (PNG, JPG, WebP), tên file, xem trước khung; nút Copy ở cùng chỗ |
| 6 | Gallery chỉ có ảnh tĩnh, không biết mẫu nào có chuyển động | Thấp | Rê chuột thì chạy chuyển động; nút "Open in Studio" và "Copy CSS" hiện khi rê |

### Thành phần (component)

| # | Vấn đề | Mức | Đề xuất |
|---|---|---|---|
| 7 | Chỉnh màu dùng ô chọn màu của trình duyệt, mỗi trình duyệt một kiểu | Cao | Popover chọn màu riêng: vùng OKLCH, ô hex, ống hút màu (EyeDropper), màu gần đây. Bấm vòng trên canvas cũng mở popover này |
| 8 | Thanh trượt không hiện giá trị, không có cách về mặc định | Vừa | Slider shadcn kèm số, nhấp đúp để về mặc định, Shift để bước lớn |
| 9 | Vòng màu khó thấy khi màu nền gần giống; chưa có trạng thái đang chọn | Vừa | Vòng có viền đôi sáng tối; vòng đang chọn to hơn và nối với ô màu tương ứng trong Inspector |
| 10 | Toast chỉ báo chữ | Thấp | Toast (Sonner) có hành động: "Undo" sau Shuffle, Reset, xoá màu; "Show file" sau khi tải |
| 11 | Chọn kiểu chỉ có lọc theo nhóm | Thấp | Ô tìm kiếm; bảng lệnh Cmd/Ctrl+K để tìm kiểu, palette, lệnh |

### Hình ảnh và token

| # | Vấn đề | Mức | Đề xuất |
|---|---|---|---|
| 12 | Nền trang nhuốm màu theo gradient: đẹp nhưng làm lệch cảm nhận màu | Vừa | Nền Neutral của preset; chỉ canvas có màu |
| 13 | Bo góc lẫn lộn (999px, 20px, 14px, 8px), cỡ chữ nhỏ lẻ (11, 12, 13px) | Vừa | Token theo preset: radius 0.625rem và các bậc suy ra; thang chữ 12 / 14 / 16 / 20 / 24 |
| 14 | Chữ gợi ý dưới canvas nhỏ và nhạt | Thấp | Đưa vào tooltip và bảng phím tắt; giữ 1 dòng gợi ý khi lần đầu dùng |

### Chuyển động (animation)

| # | Đề xuất |
|---|---|
| 15 | Đổi kiểu: canvas chuyển mờ dần 200ms thay vì nhảy |
| 16 | Dialog, Popover, Sheet: phóng nhẹ và mờ vào 150 đến 200ms, easing ra nhanh; Sheet điện thoại theo tay vuốt |
| 17 | Ảnh kiểu: rê chuột thì chạy chuyển động thật (render theo yêu cầu, dừng khi rời chuột) |
| 18 | Video: vòng lặp liền (khung cuối khớp khung đầu), để video làm nền web không bị giật khi lặp |
| 19 | Tất cả tắt khi người dùng bật giảm chuyển động (`prefers-reduced-motion`) |

### Hiệu năng

| # | Đề xuất |
|---|---|
| 20 | Vẽ 34 ảnh kiểu bằng OffscreenCanvas trong Web Worker để không làm giật lúc kéo vòng màu |
| 21 | Chỉ dịch shader của kiểu đang thấy; ảnh kiểu lưu đệm theo bộ màu |

## 4. Cái giữ, cái làm lại

**Giữ nguyên** (đã ổn và có test): engine WebGL (`src/engine/*`), dữ liệu (`src/data/*`), trạng thái thiết kế và Undo (`src/state/*`), khoá localStorage `gs-*-v1`, link chia sẻ `#d=`, bộ e2e (sửa selector).

**Làm lại**: toàn bộ giao diện, routing, CSS, component.

## 5. Các bước (mỗi bước một PR, CI xanh mới merge)

| Bước | Nội dung | Xong khi |
|---|---|---|
| 1 | Dựng Next.js 16 (App Router), Tailwind 4, shadcn theo preset, thay Lucide bằng HL Icons, token sáng/tối, CI | Trang trống chạy trên Vercel, `lucide-react` không có trong repo |
| 2 | Studio bố cục mới (desktop 3 cột, điện thoại sheet 3 tab), nối engine cũ | Làm được mọi việc bản 1.0 làm được; e2e cũ qua |
| 3 | Color picker, Slider có số, thanh điều khiển trên canvas, Export dialog, Toast có Undo | Test mới cho từng thứ |
| 4 | Gallery, Palettes, Saved (Sheet), What's new (Popover), trang 404 | axe 0 lỗi |
| 5 | SEO: `/gradients/[slug]` 34 trang, ảnh OG từng kiểu, sitemap (theo `ke-hoach-seo.md`). **Xong 21/12**: tên Healing Studio, tên miền Vercel, tiếng Anh | Lighthouse SEO 100 (chạy khi deploy) |
| 6 | Chuyển động, bảng lệnh Cmd/Ctrl+K, worker cho ảnh kiểu. **Xong 21/12**, cả video vòng lặp liền (#18): trộn hình ở t và t trừ độ dài clip, không phải sửa shader | Không giật khi kéo trên máy tầm trung |

Ước lượng 4 đến 6 phiên. Bản 1.0 vẫn chạy trên Vercel tới khi bước 2 xong; làm trên nhánh dài `claude/v2`, merge từng bước vào nhánh đó, xong bước 2 mới đưa lên `main`.

## 6. Cần Linh quyết

1. **Duyệt đổi stack** sang Next.js 16, Tailwind 4, shadcn (Base UI, preset `b27MIq36`)? (Tôi đề xuất: có.)
2. **Màu vàng**: chỉ cho nút chính và trạng thái chọn (tôi đề xuất), hay dùng rộng như ảnh preview của preset?
3. **Bố cục**: editor 3 cột như trên (tôi đề xuất), hay giữ 2 cột nhưng chia Inspector thành tab?
4. **SEO** (từ kế hoạch trước): tên miền; ngôn ngữ trang kiểu; dạng đường dẫn `/gradients/mesh-gradient`.
5. **Xem mockup trước khi code?** Tôi có thể dựng mockup tĩnh (desktop và điện thoại, sáng và tối) để Linh duyệt bố cục trong 1 phiên, trước bước 1.
