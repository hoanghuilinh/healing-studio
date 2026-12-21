# HANDOFF

## Trạng thái (21/12/2026, cuối ngày)

**Đã ra mắt v2 (21/12): https://healingstudio.vercel.app** (2 lần deploy: bản đầu, rồi bản có `SITE_URL` đúng). Lighthouse: Studio SEO 100, A11y 100, Best 100, Perf 85; `/gradients` và trang kiểu SEO 100, A11y 100, Best 100, Perf 99.
**v2, bước 6 đã lên `main` (PR #17):** đổi kiểu thì canvas mờ dần 200ms; thẻ kiểu trong Studio chạy khi rê chuột (một canvas WebGL dùng chung, WebKit không còn báo quá nhiều context); bảng lệnh Cmd/Ctrl+K và nút Search trên header (kiểu, palette, mẫu Gallery, lệnh); 34 ảnh kiểu vẽ trong Web Worker bằng OffscreenCanvas (`src/engine/thumbs.ts`, tự quay về luồng chính nếu trình duyệt không hỗ trợ). Sửa lỗi: đóng bảng chọn màu từng thêm một bước Undo thừa. Chưa làm: video vòng lặp liền.
**v2, bước 5 (SEO) đã lên `main` (PR #16):** 34 trang `/gradients/<tên>-gradient` dựng sẵn thành HTML tĩnh (giới thiệu riêng từng kiểu, ảnh lớn, 3 ví dụ bảng màu, cách làm, câu hỏi thường gặp, JSON-LD `WebApplication` và `FAQPage`, canonical, ảnh chia sẻ riêng), trang `/gradients`, `sitemap.xml`, `robots.txt`. Ảnh vẽ bằng chính renderer qua `npm run images`; `og.jpg` vẽ lại với tên Healing Studio. Studio mở được từ link `/?style=conic&palette=lagoon`. `src/proxy.ts` trả 404 ngay cho kiểu không có. Lighthouse chưa chạy (cần bản deploy).
**v2, bước 1 đến 4 đã lên `main` (PR #11, #12, #13). Bước 4:** Gallery chạy chuyển động khi rê chuột, có nút Copy CSS và Open in Studio; Saved thành ngăn kéo; What's new thành popover cạnh logo, chấm vàng tới khi đọc; thêm ghi chú bản 2.0 vào What's new. **Bước 3:** bảng chọn màu riêng (Popover: vùng màu, hue, hex, ống hút màu, màu gần đây; mở từ ô màu hoặc bấm vòng màu trên canvas), Slider shadcn có số, thanh điều khiển nổi trên canvas (Play/Pause, tốc độ 0.5× / 1× / 2×, khung 16:9 / 1:1 / 9:16 / Free, toàn màn hình; phím Space để chạy hoặc dừng), hộp thoại Export 3 tab (Image: cỡ, PNG / JPG / WebP, tên file, khung xem trước, Copy image; Video; CSS), toast Sonner có Undo. Production vẫn là bản 1.0 (deploy tự động đã tắt).
**Kế hoạch v2 đã xong hết và đã lên production** (PR #19 đến #21, deploy 21/12): video "Seamless loop", chuyển hướng địa chỉ cũ, README tiếng Anh. Web Analytics đã bật. **Google Search Console đã xác minh** (21/12) bằng tệp `public/googlee20fee7ccd1d8107.html`: **không xoá tệp này**, Google cần nó để giữ quyền sở hữu.
**Gói Pro của Gradient Builder đã lên production (deploy 21/12, sau PR #27):** Rang, Melt, Kasane, Export mở rộng và link Report an issue. Lighthouse: `/` SEO 100, A11y 100, Best 100, Perf 88; `/gradients` 100 cả bốn; `/gradients/aurora-gradient` SEO 100, A11y 100, Best 100, Perf 99. Đã kiểm tra trên bản thật: canonical, sitemap 36 địa chỉ, tên kiểu sai trả 404, địa chỉ cũ chuyển 308, 3 kiểu Pro vẽ đúng, không lỗi console.
**Tốc độ trang chủ (PR #29, đã merge):** LCP là ảnh nhỏ của các kiểu trong bảng Style. Ba thay đổi: mã vẽ gốc của Rang, Melt, Kasane tách ra chunk riêng, tải khi cần (trong lúc chờ thì vẽ dải màu tạm, tới thì tự vẽ lại); worker gửi ảnh nhỏ từng đợt 4 ảnh; mã Studio tải cùng lượt với JS khung trang (bỏ `next/dynamic`, vẫn chỉ hiển thị trong trình duyệt). Lighthouse trên bản build ở máy: Perf 86 đến 90 thành 94, LCP 3,5 thành 3,0 giây, Speed Index 2,3 thành 1,2 giây.
**Phần Pro của Gradient Builder, PR 1 (Rang) đã merge (#24):** Rang giờ là đúng mã gốc khôi phục từ feralui.dev (repo gốc đã mất; Linh đồng sở hữu với Sarthak Navalekar). 8 Form, 16 preset, 29 palette (8 đến 10 màu), 12 thanh trượt Form / Light / Ground, thanh dải màu kéo được. Đã so điểm ảnh 29 palette với bản gốc: lệch 0. **PR 2 (Melt) đã merge (#25):** mã gốc giữ nguyên, 29 palette (5 đến 8 màu), 13 thanh trượt Bands / Seams / Colour / Motion và Direction; so 29 palette với bản gốc (dial ngẫu nhiên, nhiều thời điểm): lệch 0. Nhóm Finish của bản gốc (Soften 0 đến 80 px cho cả 3 kiểu Pro, Noise 0 đến 100% cho Melt) đã thêm ở `src/engine/pro/finish-original.js` (blur và grain chép từ hàm `so()` và `w2()` của bản gốc; grain gốc dùng nhiễu ngẫu nhiên nên không so điểm ảnh được), dữ liệu ở `Design.finish`. **PR 3 (Kasane) đã merge (#26):** mã gốc giữ nguyên (vẽ bằng CPU), 32 palette (mặc định January sunrise và 31 palette Pro, mỗi palette kèm dial), 10 thanh trượt Paint / Light; so 62 ảnh với bản gốc: lệch 0. **PR 4 (Export mở rộng) đã merge (#27):** thêm SVG (bọc PNG đã vẽ), cỡ Instagram post và story, tab Code gồm CSS, HTML (trang dựng sẵn), React (component không phụ thuộc), JSON (dial và màu ở hex, RGB, OKLCH, kèm link). Mã ở `src/engine/code-export.ts`. **Finish (PR #30, đã merge)** như trên. **PNG 16-bit thật (PR #31, đã merge):** đường vẽ 16-bit gốc của Rang (`Em`), Kasane (`lF`), Melt (`$m`) và bộ ghi PNG 16-bit chạy trong worker của bản gốc, ở `src/engine/pro/png16-original.js`, chỉ tải khi xuất; bọc bởi `png16.ts`. Hộp Export có Depth 16-bit / 8-bit khi chọn PNG ở kiểu Pro; Soften hoặc Noise khác 0 thì chỉ 8-bit (như bản gốc). Đã so: 8 bit cao của file 16-bit lệch file 8-bit tối đa 1,5 mức (làm tròn), 70 đến 99% giá trị nằm giữa các mức 8-bit.
**Báo lỗi:** link "Report an issue" (What's new, Cmd/Ctrl+K, toast khi xuất lỗi, chân trang trang kiểu) mở GitHub Issues với 2 mẫu `.github/ISSUE_TEMPLATE` (lỗi, ý tưởng). Đã lên production. Khi có issue mới, đọc và xử lý ở đầu phiên.
**Đã deploy 21/12 sau PR #31** (tải mã Pro khi cần, Finish, PNG 16-bit). Lighthouse bản thật: `/` SEO, A11y, Best 100, Perf 90 đến 95 (LCP 2,8 s); `/gradients` 100 cả bốn; `/gradients/aurora-gradient` Perf 99, còn lại 100. Đã kiểm tra: canonical, sitemap 36 địa chỉ, tên kiểu sai trả 404, tệp Google còn, địa chỉ cũ 308; xuất PNG 16-bit Rang, Kasane, Melt trên bản thật đúng 16-bit.
**Sau deploy (PR #33):** GitHub Actions lên v7 (Node 24); trang SEO Rang, Melt, Kasane thêm câu hỏi về PNG 16-bit và Soften. Đã thử Copy image 16-bit: Chromium tự đổi ảnh trên clipboard về 8-bit, WebKit không cho ghi trong test, nên Copy vẫn 8-bit (tooltip nói rõ), muốn 16-bit thì Download.
**PR #34:** trang SEO Rang, Melt, Kasane có ví dụ thứ ba là ảnh chính với Soften 24 (link `/?style=…&palette=…&soften=24`, Studio đọc `soften` lúc mở); `npm run images -- rang melt` vẽ lại riêng vài kiểu. Hộp Export ghi dung lượng tối đa của PNG 16-bit (6 byte mỗi điểm ảnh).
**Đã deploy lần nữa sau PR #34** (21/12): bản thật có câu hỏi 16-bit và ví dụ Soften trên trang Pro. Lighthouse: `/` Perf 90, còn lại 100; `/gradients` 100 cả bốn; `/gradients/aurora-gradient` Perf 99, còn lại 100. Canonical, sitemap 36 địa chỉ, 404, tệp Google đều đúng.
**PR #36 (đã deploy 21/12; Lighthouse `/` Perf 90, `/gradients` và `/gradients/aurora-gradient` 100 cả bốn):** bước "How to make it" trên trang SEO lấy từ `howToSteps()` trong `src/data/style-pages.ts` (đúng số màu tối đa, nhóm dial và Finish của kiểu Pro, đủ định dạng xuất). Ảnh chia sẻ Rang, Melt, Kasane ghi "True 16-bit PNG".
**PR #40 (đã deploy 21/12; trên bản thật giả lập iPhone và Pixel đã hết 2 lỗi; Lighthouse `/` Perf 95, `/gradients` 100, `/gradients/aurora-gradient` 99, các mục khác 100):** thử giả lập iPhone 13 và Pixel 7 thì thấy 2 lỗi có từ trước: (1) thanh trượt ở tab Adjust trên điện thoại mất nút kéo ở mọi kiểu, vì Base UI đo nút kéo lúc tạo, mà tab đang ẩn (`display: none`) nên đo ra 0 và không đo lại; sửa bằng `key` cho Inspector theo tab, để thanh trượt tạo lại khi tab hiện. (2) Hộp Export cao hơn màn hình điện thoại, không cuộn tới nút Download; mọi Dialog giờ có `max-h` và cuộn được. Có test e2e ở 375px.
**v3, bước 1 (nhánh `claude/v3-buoc-1-xofl2g`, xem `docs/ke-hoach-v3.md`):** Studio chuyển sang `/tools/gradient` (canonical, tiêu đề, ảnh chia sẻ `public/og/gradient-tool.jpg` riêng). `/` thành trang chủ tĩnh liệt kê công cụ (Gradient generator, Gradient styles, danh sách "On the way"), ảnh chia sẻ mới `public/og.jpg` (Melt, câu "Free design tools in your browser"). Link cũ chạy tiếp: `/?style=` chuyển 308 trên máy chủ; `/#d=`, `/#gallery`... chuyển bằng script nhỏ trên trang chủ. Header trang tĩnh: Tools, Gradient, Styles; logo trong Studio về `/`. Sitemap thêm `/tools/gradient`. e2e: test Studio mở `/tools/gradient`, thêm test trang chủ và link cũ, axe trang chủ. Chromium qua hết trên máy cloud (WebKit không cài ở đó, CI chạy). Đã merge (PR #42).
**Sau bước 1 (Linh duyệt đề xuất 21/12):** PR #43 (đã merge): JSON-LD `WebSite` và `ItemList` ở trang chủ; `/tools/gradient` có phần giới thiệu, cách làm, câu hỏi (FAQPage) dưới Studio; What's new bản 2.1. **Screenshot studio** (`/tools/screenshot`, gộp bước 2 và 3 của v3): ảnh chụp màn hình trên nền gradient (khung trình duyệt hoặc điện thoại, bo góc, bóng, cỡ Dribbble, X, LinkedIn, vuông, story) và chế độ Social image (logo, tiêu đề, dòng phụ; share card, X header, LinkedIn cover, YouTube banner). Nền: 34 kiểu (ảnh ví dụ có sẵn) và gradient vừa làm ở công cụ gradient. Xuất PNG, JPG, WebP, Copy. Nhãn "Made with Healing Studio" tuỳ chọn, mặc định tắt. Ảnh không lưu, không gửi đi; cài đặt lưu ở `gs-screenshot-draft-v1`. Phần dùng chung mới: `tool-shell.tsx`, `theme.ts`, `upload.ts` (làm sạch SVG), `storage.ts` (`toolKey`). Ảnh thẻ trang chủ `public/tools/screenshot.webp` và ảnh chia sẻ `public/og/screenshot-tool.jpg` vẽ bằng `npm run images -- tools`. Chưa deploy.
**Trang mẫu Screenshot studio:** 5 mẫu ở `src/data/screenshot-templates.ts`, mỗi mẫu một trang `/tools/screenshot/<tên>` (Open Graph image maker, Dribbble shot mockup, App screenshot mockup, X header maker, LinkedIn banner maker), có ảnh ví dụ, cách làm, câu hỏi, JSON-LD, sitemap; tên lạ trả 404 (`src/proxy.ts`). Nút "Use this template" mở `/tools/screenshot?template=<tên>`. Ảnh ví dụ và ảnh chia sẻ vẽ bằng `npm run images -- tools`.
**Logo grid** (`/tools/logo-grid`, bước 4 của v3): 7 loại lưới (lưới vuông, đường chéo, vòng tròn, vòng tròn vàng, xoắn ốc vàng, keyline icon, một phần ba; `src/tools/logo-grid/grid.ts`) vẽ bằng SVG trên khung 1024, logo đặt giữa (cỡ, độ mờ), màu nét, độ dày, độ mờ, nền trắng, tối hoặc trong suốt. Xuất SVG (lưới là vector, logo nhúng dạng data URL) hoặc PNG 1024, 2048, 4096; Copy. Cài đặt lưu ở `gs-logo-grid-draft-v1`. Chưa có vẽ nét tự do (để dành). Header trang tĩnh gọn còn Tools và Styles, vì trang chủ đã liệt kê đủ công cụ.
**Tiếp theo:** chờ Google lập chỉ mục (vài ngày đến 2 tuần), rồi xem mục Hiệu suất trong Search Console để chọn kiểu gradient mới nên làm. Linh thử bản thật trên điện thoại theo `docs/kiem-tra-dien-thoai.md` và nhắn số mục lỗi.
**Repo:** GitHub đã đổi tên thành `hoanghuilinh/healing-studio` (Public). Link cũ `gradient-studio` vẫn tự chuyển hướng.
**Chạy ở máy Linh** (không còn phiên cloud): cài trình duyệt cho e2e một lần bằng `npx playwright install chromium webkit`.


- Bản 1.0 đã xong và nằm trên `main`: 34 kiểu trong 4 nhóm (Soft, Lines, Shapes, Scenes), Gallery 24 mẫu, Palettes 12 bộ, Saved, What's new, xuất PNG (tới 5K), copy ảnh vào clipboard (3 cỡ, phím tắt Cmd/Ctrl+C ở Studio khi không chọn chữ; không dùng Cmd/Ctrl+Shift+C vì trùng phím mở DevTools), CSS, video (WebM, MP4 trên Safari), link chia sẻ, sáng và tối.
- Miễn phí hoàn toàn, giấy phép MIT. Không còn gói Pro.
- Undo/Redo (nút ở mục Colours, Cmd/Ctrl+Z, Cmd/Ctrl+Shift+Z hoặc Ctrl+Y), gom thao tác kéo liên tục thành một bước. Bảng phím tắt: bấm `?` hoặc nút bàn phím.
- CI: job `check` (lint, typecheck, build) và job `e2e` chạy Chromium và WebKit (Safari) (Playwright: 34 kiểu vẽ được, xuất PNG, link chia sẻ, axe 0 lỗi ở 3 trang, ngăn kéo, popover, bảng chọn màu và Export, 375px và 1280px, sáng và tối).
- Video WebM có thời lượng đúng (trước đây trình phát báo không rõ, không tua được).
- **Host: Vercel** (project `healing-studio` trong hoanghuilinh's projects, trước tên là `gradient-studio`; production https://healingstudio.vercel.app). **Deploy tự động đã tắt** (`"git": {"deploymentEnabled": false}` trong `vercel.json`): gói Hobby giới hạn 100 lần deploy, Linh xem thử ở `localhost`. Push hay merge PR không deploy nữa; production vẫn là bản trước đó. Chỉ deploy khi Linh yêu cầu (xem mục "Deploy khi Linh yêu cầu" trong `CLAUDE.md`). Hobby chỉ deploy commit do Linh làm tác giả: luôn commit bằng email noreply của Linh.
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
| 21/12 | Khôi phục Rang từ bundle production của feralui.dev, giữ nguyên mã gốc | Repo Gradient Builder đã mất; giữ nguyên công thức thì ảnh giống bản gốc 100% (đã so điểm ảnh), viết lại sẽ chỉ gần giống |
| 21/12 | Ruleset `main`: bắt buộc `check` và `e2e` xanh; mọi PR bật auto-merge | Linh không phải chờ rồi nhắn merge; code chỉ vào `main` khi đã qua CI. Sửa hoặc tắt tại https://github.com/hoanghuilinh/healing-studio/settings/rules |
| 14/12 | Tắt deploy tự động của Vercel, xem thử ở `localhost` | Hobby giới hạn 100 lần deploy; chỉ deploy khi Linh yêu cầu để chia sẻ |
| 11/12 | Thêm `@vercel/analytics` (tải khi cần, chỉ trên Vercel) | Biết lượng người dùng; không cookie nên không cần banner đồng ý |
| 11/12 | v2: Next.js 16, Tailwind 4, shadcn (preset `b27MIq36`, Base UI, Neutral, vàng), icon HL thay Lucide | Cần trang SEO, đã ở Vercel, chung stack với Healing Icons. Xem `docs/ke-hoach-v2.md` |
| 11/12 | v2: bố cục 3 cột, vàng chỉ cho nút chính | Chỉnh màu cần nền trung tính; chỉnh màu không phải cuộn qua 34 kiểu |
| 11/12 | Thêm `@playwright/test` (khoá 1.63.0) và `@axe-core/playwright` | Kiểm tra giao diện và a11y tự động trong CI thay cho chạy tay |

## Việc Linh cần làm

**Nên làm sớm**
- Search Console: https://search.google.com/search-console (property `https://healingstudio.vercel.app/`, đã xác minh). Nếu chưa gửi `sitemap.xml` thì vào Sơ đồ trang web để gửi.
- Thử bản thật trên điện thoại theo `docs/kiem-tra-dien-thoai.md`.
- Tên miền riêng (nếu sau này mua): gắn tại https://vercel.com/hoanghuilinhs-projects/healing-studio/settings/domains rồi đổi `SITE_URL` và chuyển hướng trong `next.config.ts`.

**Ghi nhớ**
- Tên trong LICENSE là "Linh Hoang". Báo Claude nếu muốn đổi.
- Deploy chỉ khi Linh yêu cầu (xem `CLAUDE.md`).

## Việc tiếp theo

Xem mục "Đề xuất thêm" trong báo cáo gần nhất của Claude.
