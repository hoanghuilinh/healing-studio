# Kế hoạch v3: Healing Studio thành studio nhiều công cụ

Trạng thái: **Linh đã duyệt hướng đi (21/12/2026, "Làm luôn nhé")**. Bước 1 làm ngay; từ bước 2, mỗi bước một nhánh `claude/v3-buoc-<n>` và một PR vào `main`. Thứ tự bước 2 trở đi chốt lại khi có số liệu Search Console (1 đến 2 tuần sau 21/12).

## 1. Định hướng

Healing Studio là nơi designer vào để làm nhanh những thứ hay phải làm: nền gradient, ảnh chia sẻ, icon, mockup, video giới thiệu. Mỗi công cụ:

- **Chạy hết trong trình duyệt.** Không đăng nhập, không gửi file lên server. Ảnh và logo của người dùng không rời máy họ. Đây là điểm bán hàng, ghi rõ trên trang.
- **Miễn phí, mã nguồn mở (MIT).** Không tốn chi phí server (Vercel Hobby chỉ phục vụ file tĩnh).
- **Có trang SEO riêng** cho công cụ và cho từng template, như `/gradients/<tên>-gradient` hiện nay.
- **Dùng chung** khung giao diện, tải file, hộp Export, hệ template.

## 2. Cấu trúc địa chỉ

| Địa chỉ | Nội dung |
|---|---|
| `/` | Trang chủ: danh sách công cụ (HTML tĩnh) |
| `/tools/gradient` | Công cụ gradient (Studio hiện nay) |
| `/tools/<tên>` | Các công cụ sau |
| `/gradients`, `/gradients/<tên>-gradient` | Thư viện kiểu gradient (giữ nguyên) |
| `/<thư viện template>` | Mỗi công cụ có template thì có trang thư viện riêng, ví dụ `/app-icons`, `/mockups` |

Link cũ phải chạy tiếp:

- `/?style=...&palette=...` chuyển hướng 308 sang `/tools/gradient?...` (máy chủ, `next.config.ts`).
- `/#d=...` (link chia sẻ), `/#gallery`, `/#palettes`, `/#saved`, `/#news`: máy chủ không thấy phần `#`, nên trang chủ có một đoạn script nhỏ chạy trước khi vẽ, chuyển sang `/tools/gradient#...`.
- Bản lưu (`gs-draft-v1`, `gs-saved-v1`...) giữ nguyên khoá, không mất gì.

## 3. Phần dùng chung (làm dần khi công cụ cần)

| Phần | Việc | Ghi chú |
|---|---|---|
| Khung giao diện | Header chung (logo về `/`, danh sách công cụ), bố cục 3 cột như Studio | Đã có: `src/components/tool-shell.tsx`. Screenshot studio dùng `ToolLayout`; Studio gradient dùng chung `Brand` và `useTheme`, bố cục riêng giữ nguyên (nhiều chi tiết riêng, chuyển khi cần) |
| Tải file lên | SVG, PNG, JPG, WebP, GIF; kéo thả, dán từ clipboard; đọc ngay trong trình duyệt | Đã có: `src/lib/upload.ts` (`loadImageFile`, `sanitizeSvg`, `useImageDrop`) |
| Hộp Export | PNG (cả 16-bit), JPG, WebP, SVG, video đã có | Thêm GIF: cần thư viện ghi GIF, xin duyệt khi tới |
| Hệ template | Template là JSON (tên, cỡ, lớp, tham số), có ảnh xem trước vẽ bằng `npm run images` | Mỗi template một trang SEO |
| Bộ máy chuyển động | Timeline, keyframe, easing; xuất video và GIF | Dùng chung cho app icon có hiệu ứng, video showcase, video thương hiệu |

## 4. Các bước

| Bước | Việc | Dùng lại | Độ khó |
|---|---|---|---|
| **1** (xong, PR #42, #43) | Trang chủ công cụ; Studio sang `/tools/gradient`; chuyển hướng link cũ; header chung trỏ đúng | | Thấp |
| **2 + 3** (gộp: Screenshot studio, `/tools/screenshot`) | **Làm đẹp ảnh chụp màn hình**: ảnh UI trên nền gradient, bo góc, bóng, khung trình duyệt hoặc điện thoại; cỡ Dribbble, X, LinkedIn | Bộ vẽ gradient, Export | Thấp đến vừa |
| | **Ảnh chia sẻ và banner**: logo, tiêu đề, gradient; 1200×630, bìa LinkedIn, X, YouTube. Chế độ "Social image" của cùng công cụ (chung bố cục "ảnh trên nền gradient") | Bộ vẽ gradient, `capture` | Thấp |
| **4** (Logo grid, `/tools/logo-grid`) | **Logo grid**: lưới mẫu (vòng tròn vàng, lưới chéo, keyline), vẽ đường và hình, xuất SVG, PNG | | Vừa |
| **5** (App icon, `/tools/app-icon`) | **Favicon và app icon**: logo SVG, nền gradient, squircle, bóng, kính; xuất đủ cỡ iOS, Android, macOS, web (`favicon.ico`, `manifest.json`) | Bộ vẽ gradient | Vừa |
| **6** (Image effects, `/tools/image-effects`) | **Effect cho ảnh**: grain, duotone, halftone, chromatic, blur, gradient map | WebGL, Effects | Thấp đến vừa |
| 7 (kế hoạch chi tiết: `docs/ke-hoach-buoc-7.md`, chờ duyệt) | **Bộ máy chuyển động**, rồi **video showcase** (ảnh thiết kế thành video, GIF) | Video export | Khó |
| **8** (Logo intro, `/tools/logo-intro`) | **Video thương hiệu**: logo SVG thành intro, outro | Bộ máy chuyển động | Khó |
| **9** (Mockup studio, `/tools/mockup`; `docs/ke-hoach-buoc-9.md`) | **Mockup scene**: thiết kế đặt vào cảnh (điện thoại, laptop, poster), có phối cảnh và ánh sáng | | Vừa đến khó; cần ảnh nền có bản quyền rõ |

Ý tưởng để dành (làm khi có số liệu cho thấy người ta tìm): lấy bảng màu từ ảnh và xuất token; thang màu đủ tương phản theo OKLCH; hình nền đủ cỡ cho mọi thiết bị; chữ và hình tô gradient; ảnh nhiễu và hoa văn lặp; squircle; bóng mượt và kính; easing; loader; chia ảnh thành carousel; ảnh trước và sau.

## 5. Bước 1 chi tiết

- `src/app/tools/gradient/page.tsx`: Studio, canonical `/tools/gradient`, tiêu đề và ảnh chia sẻ riêng.
- `src/app/page.tsx`: trang chủ tĩnh. h1 "Healing Studio", một câu định vị, thẻ công cụ Gradient (ảnh, mô tả, link mở), thẻ Thư viện kiểu (`/gradients`), danh sách "On the way" (các bước 2 đến 9, không phải link). Script chuyển link `#` cũ.
- `next.config.ts`: `/` có `?style=` chuyển 308 sang `/tools/gradient`.
- Header trang tĩnh: logo về `/`; nav Tools (`/`), Gradient (`/tools/gradient`), Styles (`/gradients`); nút vàng "Make a gradient" trên trang kiểu.
- Trong Studio: logo trỏ về `/`.
- Trang kiểu: link mở Studio thành `/tools/gradient?style=...`.
- Sitemap thêm `/tools/gradient`; ảnh chia sẻ trang chủ vẽ lại với câu mới, ảnh cũ thành ảnh của công cụ gradient.
- e2e: các test Studio mở `/tools/gradient`; thêm test trang chủ (axe, link) và test link cũ (`?style=`, `#d=`, `#gallery`).

## 6. Việc chờ Linh quyết

- **Thứ tự bước 2 trở đi**: chốt khi có số liệu Search Console.
- **Tên miền riêng**: nên có trước khi thêm nhiều công cụ (chuyển sớm đỡ mất thứ hạng).
- **Tên "Healing Studio"**: giữ, kèm câu định vị cho cả studio, hay đổi.
- **Thư viện mới** (bộ ghi GIF, ghép video): xin duyệt khi tới bước cần.
