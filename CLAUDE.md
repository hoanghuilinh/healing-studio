# Healing Studio: hướng dẫn cho Claude

(Trước đây tên là Gradient Studio. Thư mục trên máy, project Vercel và khoá `gs-` trong localStorage vẫn giữ tên cũ.)

Trình tạo gradient miễn phí, mã nguồn mở (MIT). Next.js 16 (App Router) + React 19 + TypeScript, Tailwind 4, shadcn (preset `b27MIq36`, Base UI), vẽ bằng WebGL. Chủ dự án: Linh.

v3 (studio nhiều công cụ, `docs/ke-hoach-v3.md`) đã xong và đã publish ngày 26/12/2026; tình trạng và việc tiếp theo ở `docs/HANDOFF.md`. Công cụ gradient: `src/components/` (`app.tsx` là gốc), trang `/tools/gradient`. Công cụ khác: `src/tools/<tên>/`, trang `/tools/<tên>`. Thêm công cụ mới: một mục trong `src/data/tools.ts` (trang chủ, trang `/for/<nhóm>`, sitemap và JSON-LD đọc từ đây; các trang con ghi thêm vào `PAGES` trong `src/data/examples.ts`), What's new (`LATEST` trong `src/data/changelog.ts`, ghi `about` là công cụ nào; hiện ở popover của công cụ gradient và trang `/whats-new`), ảnh thẻ qua `npm run images -- tools`. Phần dùng chung: khung `src/components/tool-shell.tsx` (`Brand`, `ToolHeader`, `ToolLayout`), sáng tối `src/lib/theme.ts`, tải file `src/lib/upload.ts` (thả và dán: `src/lib/drop.ts`; ảnh HEIC của iPhone: `src/lib/heic/`), vẽ ảnh thu nhỏ `src/lib/draw-picture.ts`, lưu trữ `src/lib/storage.ts`, nền gradient `src/lib/backgrounds.ts` + `src/components/background-picker.tsx`, ghi ZIP, ICO, PNG RGB `src/lib/files.ts`, nén zlib chặt hơn trình duyệt `src/lib/deflate.ts`, PDF và EPS cho nhà in `src/lib/print-files.ts` (đường viền SVG đọc qua `path-steps.ts`), ảnh hay logo của người dùng trong một file SVG `src/lib/inside-svg.ts` (`insideSvg`), file chữ của người dùng (CSV của Excel không phải UTF-8) `src/lib/text-file.ts` (`readText`), nút làm ra một file `src/state/run.ts` (`useRun`), thông báo có nút `src/lib/toast-with.ts` (`toastWith`, không viết `action` trong `toast`), chỗ nghỉ giữa một việc dài `src/lib/breathe.ts` (`breathe`, không `setTimeout`), việc mất nhiều giây `src/lib/under-way.ts` (`underWay`: tên tab nói tới đâu khi người dùng sang tab khác, hỏi trước khi đóng tab, giữ màn hình sáng; `tabSays`: chỉ tên tab), kiểu file chọn lần trước `src/state/chosen.ts` (`useChosen`), ảnh thả sau thì tính dù ảnh trước mở lâu hơn `src/state/newest.ts` (`useNewest`, `useInTurn`), khung xem trước đủ nét cho màn hình đang dùng `src/state/sharp.ts` (`useSharp`), bộ máy chuyển động `src/lib/motion/`, thiết bị và phối cảnh 3D `src/lib/mockup/`, trang của một công cụ `src/components/tool-page.tsx`, trang mẫu `src/components/template-page.tsx` (có ảnh: `picture-page.tsx`), ảnh của trang `src/components/picture.tsx` (`Picture`, không dùng `next/image`; mỗi ảnh có bản nửa bề rộng `*.half.webp` cạnh nó), link trong site `src/components/link.tsx` (`Link`, không nhập thẳng `next/link`), phần của trang chữ (mục, bảng, câu hỏi) `src/components/page-parts.tsx`, mã có nút Copy và thẻ đúng, sai `src/components/page-code.tsx`, nút chọn, thả, dán ảnh trên trang con rồi mở công cụ `src/components/bring.tsx`, hai ảnh trước sau có mép kéo `src/components/sides.tsx`, dòng nhắc trên đầu công cụ khi trình duyệt cản việc lưu file `src/components/browser-note.tsx` (trình duyệt nhúng trong app khác; trình duyệt giấu ảnh khỏi trang: `src/lib/reads.ts`), trang đang được trình duyệt dịch `src/lib/translated.ts` (test: `e2e/translate.ts`), chữ người dùng gõ từ mọi bàn phím `src/lib/typed.ts` (`letterOf` cho phím tắt, `inLatin` cho số, màu và số điện thoại; tên, mật khẩu và đoạn chữ thì giữ nguyên), bàn phím và trình đọc màn hình: tắt nút bằng `src/lib/off.ts` (`off`, không dùng `disabled`), thứ di bằng phím mũi tên `src/lib/movable.ts`, chỗ đứng khi thứ đang chọn biến mất, và không nằm sau thanh nào `src/lib/keep-place.ts`, lời của nút đang chạy `src/components/doing.tsx`, tiêu đề, mô tả và dữ liệu cho máy tìm kiếm `src/lib/seo.ts` (tiêu đề tối đa 60 ký tự kể cả tên trang, mô tả 160; có test), class `src/lib/ui.ts` và `src/lib/ui-tool.ts` (chỉ công cụ).

## Mở đầu mỗi phiên

1. `git pull` trên `main`.
2. Đọc file này, rồi `docs/HANDOFF.md` (tình trạng, việc tiếp theo, chỗ dễ vấp), rồi `docs/ui-rules.md` nếu đụng giao diện. Sắp sửa một công cụ thì tìm tên nó trong `docs/nhat-ky.md` (đã làm gì, vì sao); không cần đọc hết file đó.
3. Mọi thứ cần biết nằm trong repo. Không dựa vào bộ nhớ của phiên cũ.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy thử (Next dev server) |
| `npm run lint` | ESLint (có luật React hooks) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run build` | `next build` |
| `npm run check` | Cả ba lệnh trên, chạy trước khi commit |
| `npm run test:e2e` | Playwright trên bản build: 34 kiểu vẽ được, xuất ảnh, link chia sẻ, 34 trang SEO, axe 0 lỗi (cần `npm run build` trước) |
| `npm run check:live` | Sau khi deploy: đi hết sitemap của bản thật, mở từng công cụ, xem header và bộ đếm (40 giây) |
| `npm run check:flaky` | Test từng đỏ trong 50 lượt CI gần nhất, kể cả cái chạy lại thì xanh (GitHub không báo). Đôi khi sau đó là lỗi thật (20 giây, cần `gh`) |
| `npm run licenses` | Viết lại `public/licenses.txt` sau khi thêm, bỏ hay nâng một thư viện |
| `npm run images` | Vẽ lại ảnh trang SEO, ảnh chia sẻ và ảnh công cụ (`public/gradients`, `public/og`, `public/og.jpg`, `public/tools`) bằng chính renderer. `npm run images -- tools` chỉ vẽ ảnh công cụ, `-- half` chỉ làm bản nửa bề rộng còn thiếu. Chạy `npm run dev` trước |

## Quy tắc lâu dài

- **Icon:** chỉ dùng [HL] Icons của Linh, qua sprite `src/sprite.ts` (sinh bằng skill hl-icons, không sửa tay; gắn vào trang trong `src/app/layout.tsx`). Thêm icon: sinh lại sprite với đủ tên đang dùng, cập nhật `IconName`. Bỏ icon không còn dùng. Không Lucide, Heroicons, Font Awesome, Material, emoji.
- **shadcn:** thêm component bằng `npx shadcn@latest add <tên>`. Component sinh ra có `lucide-react`: thay ngay bằng icon HL trước khi commit; CI chặn mọi chỗ còn `lucide-react`.
- **Không dùng dấu gạch ngang dài** (U+2014) ở code, tài liệu, giao diện.
- **Thêm kiểu gradient:** id vào `StyleId` và mục vào `STYLES` (`src/data/styles.ts`), đoạn GLSL cùng id vào `BODIES` (`src/engine/shader.ts`), đoạn giới thiệu tiếng Anh vào `COPY` (`src/data/style-pages.ts`), rồi `npm run images`. Đoạn GLSL gán màu OKLab cho `c`; thanh trượt là `u_p.xyzw` (0..1), tối đa 4.
- **Kiểu gốc từ Gradient Builder** (`src/engine/pro/`): Linh đồng sở hữu Gradient Builder (feralui.dev/gradients) với Sarthak Navalekar; repo gốc đã mất nên mã được khôi phục từ bundle production của trang. `rang-original.js`, `melt-original.js` và `kasane-original.js` (mã vẽ, tải khi cần qua `pro/load.ts`) cùng `*-data-original.js` (dial và hàm chuẩn hoá, tải ngay), `finish-original.js` (Soften, Noise) và `png16-original.js` (PNG 16-bit thật, tải khi xuất) là mã gốc giữ nguyên, **không định dạng lại hay "dọn" công thức**; muốn sửa thì so điểm ảnh với feralui.dev trước (script so sánh: load module gốc và bản trong repo trên cùng trang, vẽ cùng đầu vào, độ lệch phải bằng 0). `rang.ts` là lớp TypeScript bọc ngoài; dữ liệu palette và preset ở `src/data/rang-pro.json` (đọc qua `sets.ts`), lấy thẳng từ module gốc. Rang vẽ qua `Renderer.renderRang` (canvas 2D rồi đưa lên WebGL), tham số ở `Design.rang`, vị trí dải màu ở `Design.divs`, tối đa 10 màu. Melt cũng vẽ qua đường này (WebGL riêng của bản gốc), tham số ở `Design.melt`, palette lấy thẳng từ `MELT_PALETTES` trong mã gốc, tối đa 8 màu; `meltTime` đổi thời gian của Studio sang thời gian gốc. Kasane (bản gốc gọi là Bokashi) vẽ bằng CPU, tham số ở `Design.kasane`, dải màu ở `Design.divs`, palette Pro ở `src/data/kasane-pro.json` (chọn palette thì lấy cả dial), tối đa 8 màu.
- **Trang SEO** `/gradients/<tên>-gradient`: HTML tĩnh, nội dung ở `src/data/style-pages.ts`. Link vào Studio dùng `<a>` thường (Studio chỉ chạy ở trình duyệt, đọc `?style=&palette=` lúc mở). `src/proxy.ts` trả 404 ngay cho tên kiểu không có.
- **Khoá localStorage** có tiền tố `gs-` và hậu tố phiên bản (`gs-draft-v1`). Mỗi công cụ mới có khoá riêng qua `toolKey('<công cụ>', '<loại>')` (`gs-screenshot-draft-v1`), đọc bằng `readStored` kèm hàm kiểm tra; công cụ gradient giữ khoá cũ. Đổi cấu trúc thì đọc được dữ liệu cũ hoặc chuyển đổi, không làm mất bản lưu của người dùng.
- **File người dùng** (ảnh, logo) chỉ đọc và vẽ trong trình duyệt, không gửi đi, không lưu vào localStorage. Luôn qua `loadImageFile` (`src/lib/upload.ts`): SVG được làm sạch (bỏ script, foreignObject, thuộc tính `on*`, link ra ngoài) trước khi vẽ. Chuyển ảnh giữa hai công cụ (ví dụ Logo grid sang Screenshot studio) chỉ qua `handOffImage` / `takeHandOff`: sessionStorage của tab, xoá ngay khi đọc; công cụ nhận ảnh thì gọi `useHanded(takeFile)` (`src/state/handed.ts`). Đoạn chữ dán ở một trang con mà công cụ mở tiếp thì qua `passText` (`src/lib/pass-text.ts`), cùng cách; các file chọn ở trang con thì qua `passFiles` (`src/lib/pass-files.ts`), chỉ trong bộ nhớ của tab.
- **Không nối tới máy chủ khác:** CSP trong `next.config.ts` chỉ cho trang nối tới chính nó, để giữ lời hứa "file ở lại máy bạn" (trang `/privacy`, test `e2e/privacy.spec.ts`). Tính năng cần nguồn ngoài (API, font, script, ảnh) thì hỏi Linh trước, rồi sửa cả CSP lẫn `/privacy`. Đổi thứ được lưu hoặc được đếm cũng phải sửa `/privacy`. Máy ảnh, micro và vị trí bị chặn cho cả site (`Permissions-Policy`); chỉ trang quét mã QR được xin máy ảnh, khi người dùng bấm nút.
- **Dữ liệu ngoài** (link chia sẻ, localStorage) luôn qua hàm kiểm tra (`isDesign`, `isShot`...) trước khi dùng.
- **Thư viện mới:** chỉ thêm khi thật cần, ghi lý do vào bảng "Quyết định đã chốt" trong HANDOFF. Thêm, bỏ hay nâng một thư viện thì chạy `npm run licenses` (tên mới thì ghi vào `LIBRARIES` trong `scripts/licenses.mjs`): file `public/licenses.txt`, có link ở chân mọi trang, mang giấy phép của mọi thứ trình duyệt nhận từ site.

## Quy trình

- Linh duyệt bằng câu "Duyệt tất cả theo đề xuất của bạn": làm hết các mục trong "Đề xuất thêm" gần nhất.
- Việc lớn (đổi stack, đổi cấu trúc dữ liệu, xoá tính năng): đề xuất kế hoạch, chờ duyệt. Việc nhỏ: cứ làm.
- Mỗi việc một nhánh `claude/<chủ-đề>`, mở PR, rồi bật auto-merge ngay: `gh pr merge <số> --auto --squash`. GitHub tự merge khi `check` và `e2e` xanh (ruleset `main` bắt buộc 2 check này, không push thẳng lên `main` được). CI lỗi thì Claude sửa và push lên nhánh. Merge xong thì xoá nhánh.
- Tác giả commit: `Linh Hoang <hoanghuilinh@users.noreply.github.com>`, cuối commit có dòng `Co-Authored-By` của Claude. Lời commit và PR viết tiếng Việt, ngắn, nói thay đổi gì và vì sao.
- Claude chạy trên máy Linh (thư mục `Desktop\Vibe Coding\gradient-studio`), `gh` đã đăng nhập: tự mở PR, merge và xoá nhánh. Đổi Settings repo: Linh làm tay, Claude gửi link thẳng tới trang cài đặt.
- Chạy e2e lần đầu trên máy: `npx playwright install chromium webkit firefox`. Chạy riêng một trình duyệt: `npm run test:e2e -- --project=chromium`.

## Deploy khi Linh yêu cầu

- Vercel **không** tự deploy (`vercel.json`: `"git": {"deploymentEnabled": false}`), vì gói Hobby giới hạn 100 lần deploy. Linh xem thử bằng `npm run dev` ở `localhost:3000`. Không gửi link preview Vercel, không tự bật lại deploy.
- Chỉ deploy khi Linh nói rõ (dự án sẵn sàng publish, hoặc cần link để chia sẻ). Khi Linh đã bảo deploy: chờ PR liên quan merge vào `main`, rồi deploy luôn, không hỏi lại.
- Cách deploy: project Vercel `healing-studio` (đã `vercel link`; CLI đã đăng nhập tài khoản Linh). Deploy từ một bản sạch của `main` để không gửi `.env.local` lên: `git worktree add --detach <thư mục tạm> origin/main`, chép `.vercel/project.json` vào, chạy `npx vercel deploy --prod --yes` ở đó, xong thì `rm -rf <thư mục> && git worktree remove <thư mục>`. Trên Windows lệnh xoá có thể báo "Permission denied" vì tiến trình Vercel còn giữ file: chạy `git worktree prune`, rồi xoá thư mục ở lần sau (lúc đó file đã được nhả).
- **Deploy từ phiên cloud** (không có máy Linh): dùng môi trường cloud `healing-studio` (mạng mở cho Vercel, GitHub, Google Fonts; token Vercel lưu ở network secret của `api.vercel.com`, proxy tự gắn, Claude không thấy giá trị). Tạo bản sạch như trên, ghi `.vercel/project.json` với `projectId` `prj_QR5xYqfCQN1MPxX9VvrKiQmxM9UK` và `orgId` `team_wrLYCEMMhBzcuOUbEjdhFcVf`, chạy `npx vercel deploy --prod --yes --token proxyinjected` (giá trị giả, không có dấu gạch ngang; proxy thay bằng token thật). Token hết hạn thì Linh tạo token mới và lưu lại trong cài đặt môi trường.
- Production: https://healingstudio.vercel.app (biến `SITE_URL` trên Vercel trỏ về đây cho canonical, ảnh chia sẻ, sitemap). Web Analytics đã bật. Google Search Console xác minh bằng tệp `public/googlee20fee7ccd1d8107.html`: không xoá. Địa chỉ cũ `gradient-studio-eight.vercel.app` chuyển hướng 308 sang địa chỉ mới (`next.config.ts`). `healing-studio.vercel.app` đã có người khác dùng.
- **Canh trang thật:** `.github/workflows/live.yml` mở trang chủ, một công cụ và script của nó, từ máy của GitHub (đặt bốn lượt mỗi giờ, GitHub bỏ phần lớn nên thực tế một đến vài giờ mới có một lượt). Không mở được trong hai phút thì lượt chạy đỏ và GitHub gửi email cho Linh. Tắt tạm: tab Actions, live, Disable workflow.
- **Bản vừa deploy có lỗi nặng:** quay về bản ngay trước trong vài giây bằng nút Instant Rollback trên trang project (Linh bấm, hoặc bảo Claude chạy `vercel rollback`; gói Hobby chỉ lùi được một bản). Sau đó Vercel không tự gắn tên miền cho bản deploy mới nữa: deploy bản đã sửa xong phải chạy thêm `vercel promote <địa chỉ của nó>` (hoặc nút Manage ở trang project), không thì trang công khai vẫn là bản cũ. Tài liệu: https://vercel.com/docs/instant-rollback.
- Sau mỗi lần deploy: `npm run check:live` (sitemap, canonical, 404, CSP, từng công cụ), rồi chạy Lighthouse 3 trang (`/`, `/gradients`, `/gradients/aurora-gradient`) bằng Chromium của Playwright (`--remote-debugging-port`), báo điểm cho Linh.

## Kiểm tra trước khi commit

```bash
npm run check
grep -rn $'\xe2\x80\x94' src docs README.md CLAUDE.md
grep -rn "lucide-react\|font-awesome\|heroicons" src
```

Hai lệnh `grep` phải không ra kết quả. Đổi giao diện thì thêm: `npm run build && npm run test:e2e` (CI cũng chạy), chụp 375px và 1280px, sáng và tối (xem `docs/ui-rules.md`).

## Báo cáo cho Linh

Tiếng Việt, ngắn gọn, thuật ngữ kỹ thuật giữ tiếng Anh. Nói rõ cái gì đã xong và đã kiểm tra, cái gì chưa thử thật, cái gì bị chặn và vì sao. Việc Linh phải tự làm trên dịch vụ ngoài: gửi link thẳng. Luôn kết thúc bằng **Đề xuất thêm** (2 đến 4 mục, mỗi mục có lý do). Cuối phiên ghi việc đã làm vào `docs/nhat-ky.md` (một đoạn ngắn ở đầu mục của nó) và sửa tình trạng trong `docs/HANDOFF.md` (giữ ngắn: file này đọc ở đầu mọi phiên).
