# HANDOFF

## Trạng thái (21/12/2026)

**v2, bước 6 xong trên nhánh `claude/v2-buoc-6`:** đổi kiểu thì canvas mờ dần 200ms; thẻ kiểu trong Studio chạy khi rê chuột (một canvas WebGL dùng chung, WebKit không còn báo quá nhiều context); bảng lệnh Cmd/Ctrl+K và nút Search trên header (kiểu, palette, mẫu Gallery, lệnh); 34 ảnh kiểu vẽ trong Web Worker bằng OffscreenCanvas (`src/engine/thumbs.ts`, tự quay về luồng chính nếu trình duyệt không hỗ trợ). Sửa lỗi: đóng bảng chọn màu từng thêm một bước Undo thừa. Chưa làm: video vòng lặp liền.
**v2, bước 5 (SEO) đã lên `main` (PR #16):** 34 trang `/gradients/<tên>-gradient` dựng sẵn thành HTML tĩnh (giới thiệu riêng từng kiểu, ảnh lớn, 3 ví dụ bảng màu, cách làm, câu hỏi thường gặp, JSON-LD `WebApplication` và `FAQPage`, canonical, ảnh chia sẻ riêng), trang `/gradients`, `sitemap.xml`, `robots.txt`. Ảnh vẽ bằng chính renderer qua `npm run images`; `og.jpg` vẽ lại với tên Healing Studio. Studio mở được từ link `/?style=conic&palette=lagoon`. `src/proxy.ts` trả 404 ngay cho kiểu không có. Lighthouse chưa chạy (cần bản deploy).
**v2, bước 1 đến 4 đã lên `main` (PR #11, #12, #13). Bước 4:** Gallery chạy chuyển động khi rê chuột, có nút Copy CSS và Open in Studio; Saved thành ngăn kéo; What's new thành popover cạnh logo, chấm vàng tới khi đọc; thêm ghi chú bản 2.0 vào What's new. **Bước 3:** bảng chọn màu riêng (Popover: vùng màu, hue, hex, ống hút màu, màu gần đây; mở từ ô màu hoặc bấm vòng màu trên canvas), Slider shadcn có số, thanh điều khiển nổi trên canvas (Play/Pause, tốc độ 0.5× / 1× / 2×, khung 16:9 / 1:1 / 9:16 / Free, toàn màn hình; phím Space để chạy hoặc dừng), hộp thoại Export 3 tab (Image: cỡ, PNG / JPG / WebP, tên file, khung xem trước, Copy image; Video; CSS), toast Sonner có Undo. Production vẫn là bản 1.0 (deploy tự động đã tắt).
**Tiếp theo:** Linh đăng nhập Vercel (`npx vercel login`), Claude đổi tên project thành `healing-studio`, deploy bản v2, chạy Lighthouse trên 3 trang mẫu và gửi sitemap cho Google Search Console. Sau đó: video vòng lặp liền.
**Repo:** GitHub đã đổi tên thành `hoanghuilinh/healing-studio` (Public). Link cũ `gradient-studio` vẫn tự chuyển hướng.
**Chạy ở máy Linh** (không còn phiên cloud): cài trình duyệt cho e2e một lần bằng `npx playwright install chromium webkit`.


- Bản 1.0 đã xong và nằm trên `main`: 34 kiểu trong 4 nhóm (Soft, Lines, Shapes, Scenes), Gallery 24 mẫu, Palettes 12 bộ, Saved, What's new, xuất PNG (tới 5K), copy ảnh vào clipboard (3 cỡ, phím tắt Cmd/Ctrl+C ở Studio khi không chọn chữ; không dùng Cmd/Ctrl+Shift+C vì trùng phím mở DevTools), CSS, video (WebM, MP4 trên Safari), link chia sẻ, sáng và tối.
- Miễn phí hoàn toàn, giấy phép MIT. Không còn gói Pro.
- Undo/Redo (nút ở mục Colours, Cmd/Ctrl+Z, Cmd/Ctrl+Shift+Z hoặc Ctrl+Y), gom thao tác kéo liên tục thành một bước. Bảng phím tắt: bấm `?` hoặc nút bàn phím.
- CI: job `check` (lint, typecheck, build) và job `e2e` chạy Chromium và WebKit (Safari) (Playwright: 34 kiểu vẽ được, xuất PNG, link chia sẻ, axe 0 lỗi ở 3 trang, ngăn kéo, popover, bảng chọn màu và Export, 375px và 1280px, sáng và tối).
- Video WebM có thời lượng đúng (trước đây trình phát báo không rõ, không tua được).
- **Host: Vercel** (project `gradient-studio` trong hoanghuilinh's projects). **Deploy tự động đã tắt** (`"git": {"deploymentEnabled": false}` trong `vercel.json`): gói Hobby giới hạn 100 lần deploy, Linh xem thử ở `localhost`. Push hay merge PR không deploy nữa; production vẫn là bản trước đó. Chỉ deploy khi Linh yêu cầu (xem mục "Deploy khi Linh yêu cầu" trong `CLAUDE.md`). Hobby chỉ deploy commit do Linh làm tác giả: luôn commit bằng email noreply của Linh.
- Vercel Web Analytics: mã đã gắn (chỉ chạy khi build trên Vercel). Gói Hobby chỉ đếm lượt xem trang; đếm sự kiện (kiểu nào được chọn, xuất định dạng nào) cần gói Pro.
- Thẻ meta mô tả và ảnh chia sẻ (`public/og.jpg`, 1200×630, chụp từ chính renderer). Tên miền trong `og:image` lấy từ Vercel lúc build.
- Trang 404 riêng (`src/app/not-found.tsx`, Tailwind).
- Đã bỏ workflow GitHub Pages (đã có Vercel). `netlify.toml` giữ lại cho ai muốn tự host.
- Repo đang **Private**.
- Bản xem thử (artifact): https://claude.ai/artifact/6Z6fmkGazKLyJUTXm2FCVJ. Trong khung này trình duyệt chặn tải file và link `#d=…`.

## Quyết định đã chốt

| Ngày | Quyết định | Lý do |
|---|---|---|
| 11/12 | Bỏ tab Text và Image | Khách hàng không dùng |
| 11/12 | Phân loại 1 tầng, 4 nhóm Soft / Lines / Shapes / Scenes, lưới ảnh xem trước | Bản cũ 2 tầng chồng chéo, khó hiểu |
| 11/12 | ~~Vite + React, không Next.js~~ (đã thay bằng v2) | Lúc 1.0 app chạy hoàn toàn ở trình duyệt, không cần SSR |
| 11/12 | CSS thuần với biến, không Tailwind / shadcn | Ít component, giao diện riêng; xem lại nếu chuyển stack |
| 11/12 | Mỗi kiểu một chương trình shader, dịch khi cần | 34 nhánh trong một shader nặng trên điện thoại |
| 11/12 | Trộn màu trong OKLab | Màu giữa sáng, không xám đục |
| 11/12 | Miễn phí, MIT, bỏ Pro | Quyết định của Linh |
| 11/12 | Thêm ESLint (`typescript-eslint`, `eslint-plugin-react-hooks`) | Bắt lỗi hook sớm, giống dự án Healing Icons |
| 11/12 | Commit bằng email noreply GitHub của Linh | Gắn với tài khoản GitHub, không lộ email công việc |
| 11/12 | Thêm `fix-webm-duration` (tải khi cần) | MediaRecorder không ghi thời lượng vào WebM; thư viện nhỏ (4 kB gzip), chỉ tải lúc xuất video |
| 11/12 | Host trên Vercel | Linh chọn; preview cho mỗi PR |
| 21/12 | Tên app Healing Studio; tên miền Vercel miễn phí; trang SEO tiếng Anh ở `/gradients/<tên>-gradient` | Linh chốt. Repo đã là `healing-studio` |
| 21/12 | Ảnh trang SEO và ảnh chia sẻ là file tĩnh vẽ bằng renderer (`npm run images`), font tiêu đề Instrument Serif | Renderer WebGL chỉ chạy ở trình duyệt nên không vẽ được lúc build trên server; ảnh tĩnh nhanh và giống hệt app |
| 14/12 | Thêm `sonner` (qua shadcn) | Toast có nút Undo theo kế hoạch v2; bỏ `next-themes` mà shadcn kéo theo vì app tự quản sáng tối |
| 21/12 | Ruleset `main`: bắt buộc `check` và `e2e` xanh; mọi PR bật auto-merge | Linh không phải chờ rồi nhắn merge; code chỉ vào `main` khi đã qua CI. Sửa hoặc tắt tại https://github.com/hoanghuilinh/healing-studio/settings/rules |
| 14/12 | Tắt deploy tự động của Vercel, xem thử ở `localhost` | Hobby giới hạn 100 lần deploy; chỉ deploy khi Linh yêu cầu để chia sẻ |
| 11/12 | Thêm `@vercel/analytics` (tải khi cần, chỉ trên Vercel) | Biết lượng người dùng; không cookie nên không cần banner đồng ý |
| 11/12 | v2: Next.js 16, Tailwind 4, shadcn (preset `b27MIq36`, Base UI, Neutral, vàng), icon HL thay Lucide | Cần trang SEO, đã ở Vercel, chung stack với Healing Icons. Xem `docs/ke-hoach-v2.md` |
| 11/12 | v2: bố cục 3 cột, vàng chỉ cho nút chính | Chỉnh màu cần nền trung tính; chỉnh màu không phải cuộn qua 34 kiểu |
| 11/12 | Thêm `@playwright/test` (khoá 1.63.0) và `@axe-core/playwright` | Kiểm tra giao diện và a11y tự động trong CI thay cho chạy tay |

## Việc Linh cần làm

**Nên làm sớm**
- Tên đã chốt (21/12): app là **Healing Studio**, tên miền dùng tên miền Vercel miễn phí. Nếu muốn địa chỉ là `healing-studio.vercel.app` thay vì `gradient-studio...`, đổi tên project ở https://vercel.com/hoanghuilinhs-projects/gradient-studio/settings (mục Project Name) trước khi deploy bản SEO.
- Chọn tên miền riêng (nếu có) trước khi làm SEO; gắn tại https://vercel.com/hoanghuilinhs-projects/gradient-studio/settings/domains
- Xem lại phần SEO tạm chốt trong `docs/ke-hoach-v2.md` (tiếng Anh, `/gradients/mesh-gradient`, tên miền Vercel).
- Thử trên điện thoại thật theo `docs/kiem-tra-dien-thoai.md` (mở `localhost` qua mạng nội bộ, hoặc khi deploy).
- Bật "Automatically delete head branches": https://github.com/hoanghuilinh/healing-studio/settings (mục Pull Requests). Còn 10 nhánh `claude/...` cũ đã merge; Claude xoá được khi Linh đồng ý.
- Bật Web Analytics khi deploy bản thật: https://vercel.com/hoanghuilinhs-projects/gradient-studio/analytics (nút Enable).

**Ghi nhớ**
- Tên trong LICENSE là "Linh Hoang". Báo Claude nếu muốn đổi.
- Deploy chỉ khi Linh yêu cầu (xem `CLAUDE.md`).

## Việc tiếp theo

Xem mục "Đề xuất thêm" trong báo cáo gần nhất của Claude.
