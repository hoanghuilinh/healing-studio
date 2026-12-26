# Quy tắc giao diện

Sửa file này trước, rồi mới code. Áp dụng cho v2 (Next.js, Tailwind 4, shadcn preset `b27MIq36`).

## Bố cục

- **Header của công cụ gradient**: logo + h1 "Healing Studio", nút "New" (mở popover What's new; chấm vàng khi có bản mới chưa đọc, nhớ bằng `gs-news-seen-v1`), nav Studio / Gallery / Palettes, nút Search (mở bảng lệnh Cmd/Ctrl+K: kiểu, palette, mẫu Gallery, lệnh), nút Saved (mở ngăn kéo bên phải), nút đổi sáng tối. Ở Studio trên máy tính có thêm nút Export (vàng) ở cuối header.
- **Studio, từ 1024px (`lg`)**: 3 cột, cao đúng một màn hình, mỗi cột tự cuộn.
  - Trái 264px: Style (ô tìm, chip lọc nhóm, lưới ảnh 2 cột theo nhóm).
  - Giữa: dòng tiêu đề (tên bộ màu, kiểu, số màu; Undo, Redo, phím tắt, Save, Share), canvas theo khung đã chọn (16:9, 1:1, 9:16 hoặc Free lấp đầy), thanh dải màu nếu kiểu dùng dải, 1 dòng gợi ý. Thanh điều khiển nổi dưới canvas (nền tối mờ): Play/Pause, tốc độ, khung, toàn màn hình.
  - Phải 320px (Inspector): Colors, Adjust, Effects, luôn hiện.
- **Studio, dưới 1024px**: canvas dính trên cùng (46svh), rồi thanh điều khiển của nó (màu theo giao diện, không nằm trên ảnh vì che mất vòng màu phía dưới), rồi dòng tiêu đề. Ngay dưới là 3 tab Style / Colors / Adjust (cũng dính), chỉ hiện một bảng. Thanh hành động dính dưới đáy: Save, Share (nút icon), Export.
- **Công cụ khác** (`/tools/<tên>`, dùng `ToolHeader` và `ToolLayout` trong `src/components/tool-shell.tsx`): header gồm logo (về `/`; trên điện thoại chỉ còn ô logo), dấu `/`, h1 là tên công cụ, nút sáng tối, rồi hành động của công cụ (nút vàng là hành động chính, ví dụ Download). Bố cục giống Studio: từ 1024px 3 cột (trái 264px, canvas, phải 320px gồm các khối xếp chồng); dưới 1024px canvas dính trên (46svh), mỗi khối một tab, thanh hành động dính đáy. Mỗi khối có h2; nhóm con h3. Dưới công cụ là phần giới thiệu tĩnh (h2 "About...", cách làm, câu hỏi) cho người cuộn xuống và cho Google.
- **Thanh hành động dưới đáy** (`layout.actions`): tối đa 4 nút trên một hàng, vừa cả màn 320px. Nút có chữ dùng `barWords` (màn hẹp bỏ icon, rất hẹp chỉ còn icon), nút copy dùng `barIcon`, nút chia sẻ là `ShareButton` (tự ẩn trên máy tính), nút chính là `btnPrimary`.
- **Sáng tối** theo thiết bị cho tới khi người dùng bấm nút đổi. Ai dùng Dark Reader thì có giao diện tối của trang (`THEME_SCRIPT`): tiện ích này đổi từng màu, kể cả màu người dùng đang chọn.
- **Ô chữ** giữ một giá trị (màu, mã): bấm vào là chọn cả ô, `{...selectsAll}`. Ô chữ trên trang tĩnh nhận cả chữ gõ trước khi script về, `useEarlyText`. Cả hai ở `src/lib/fields.ts`.
- **Ô chọn trên trang tĩnh** (ô tích, ô màu, danh sách, thanh trượt) có `autoComplete="off"`: Firefox lúc tải lại và Chrome lúc quay lại tự điền giá trị cũ vào một phần các ô, còn trang vẫn theo giá trị mới. `Check`, `Hex`, `Range` đã lo cả việc này lẫn thứ được chọn trước khi script về. Canh bằng `e2e/early.spec.ts`.
- **Trên giấy và trong file PDF** trang luôn sáng, đủ màu, mọi câu trả lời mở, mã hiện hết (`@media print` trong `globals.css`, `dark:` không áp dụng ở đó). Khổ A4 chỉ rộng 718px: lưới thẻ lớn thêm `print:grid-cols-2`, không thì mỗi thẻ chiếm một tờ. Canh bằng `e2e/print.spec.ts`.
- **Header trang tĩnh** (trang chủ, `/gradients`, trang mẫu): logo, nav Tools / Styles, nút vàng "Make a gradient" trừ khi trang đã có nút chính riêng (trang chủ, trang mẫu). Công cụ mới chỉ thêm vào trang chủ, không thêm tab.
- **Công cụ có chuyển động** (Showcase video, Logo intro) mở ở trạng thái dừng trên một khung đẹp, bấm Play mới chạy, như trình phát video: không tự chạy khi trang đang mở và với người cần giảm chuyển động.
- **Công cụ có nhiều kiểu xem** (Contrast checker, Type scale): kiểu xem nằm trong cài đặt được lưu, để link chia sẻ và lúc tải lại mở đúng chỗ; đổi kiểu xem cũng là một bước undo.
- **Chữ mẫu cố ý khó đọc** (cho thấy một cặp màu chưa đạt) vẽ bằng `Drawn` (`src/tools/contrast-checker/parts.tsx`), kèm con số viết bằng chữ thường bên cạnh. Chữ nằm trên ảnh của người dùng: khung ảnh có `forced-color-adjust-none`, không thì Windows lót nền đen dưới chữ.
- **Mã trên trang tĩnh** dùng `Code`, `Case`, `Sample` (`src/components/page-code.tsx`): có sẵn nút Copy, nên mã phải đủ để chép ra là chạy; "…" chỉ ở chỗ người ta tự viết chữ của mình (`alt="…"`). Danh sách file hoặc hình vẽ phác thì thêm `plain`. Canh bằng `e2e/page-code.spec.ts`.
- **Bảng trên trang tĩnh** dùng `Table` (`src/components/page-parts.tsx`): vừa màn 320px khi có thể; bảng nhiều số thì cuộn ngang trong khung của nó và cột đầu đứng yên. Trang không bao giờ cuộn ngang.
- **Khung xem trước còn chờ ảnh** của người dùng là một nút mở hộp chọn file: `ChoosePicture` (`tool-shell.tsx`), lời ngắn, trên màn hình cảm ứng không nhắc kéo thả. Nút cần ảnh mà chưa có (Download, Copy, Share) thì hiện thông báo kèm nút Choose.
- **Mẫu sáng và mẫu tối** trong khung xem trước: `samplePair` (`ui-tool.ts`). Điện thoại vuốt ngang, mẫu kia ló ra ở mép; từ 768px thấy cả hai. Hàng nút trên khung xem trước chỉ một dòng ở 360 đến 390px: mỗi dòng lấy 40px của khung.
- **Bảng chọn màu mở từ khung xem trước:** trên điện thoại mở dưới khung, không đè lên thứ người ta đang chỉnh màu (`placed` trong `src/tools/css-gradient/colours.tsx`).
- **Kéo thả và dán:** công cụ nhận file thả vào bất cứ đâu trên trang (hiện lớp "Drop to add..." khi đang kéo) và dán bằng Cmd/Ctrl+V ngoài ô chữ, qua `useImageDrop`.
- Trang khác (Gallery, Palettes): tiêu đề h2 + một dòng mô tả, nội dung dạng lưới thẻ. Rộng tối đa 1360px. Saved là ngăn kéo (Sheet). What's new là popover, chỉ hiện phần mới của bản mới nhất; đủ mọi bản ở trang `/whats-new`, xếp theo công cụ.
- Gallery: rê chuột (hoặc focus) vào thẻ thì thẻ chạy chuyển động thật và hiện 2 nút "Copy CSS", "Open in Studio". Màn hình cảm ứng luôn hiện 2 nút. Mỗi lúc chỉ một thẻ chạy, tắt khi bật giảm chuyển động.
- Cấp tiêu đề: h1 là tên app; mỗi trang và mỗi khối trong Studio (Style, Colors, Adjust, Effects) là h2; mục con là h3. Không nhảy cấp. Tiêu đề bị ẩn trên điện thoại dùng `sr-only`, không `hidden`.
- Trang SEO `/gradients` và `/gradients/<tên>-gradient` (HTML tĩnh): header trang tĩnh (xem trên), h1 là tên trang, ảnh lớn, 3 ví dụ bảng màu khác, cách làm, câu hỏi (`<details>`), kiểu cùng nhóm. Rộng tối đa 1024px (trang kiểu) và 1360px (danh sách).
- Điều hướng bằng `#hash` (`#gallery`, `#palettes`); Studio không có hash. Link cũ `#saved`, `#news` mở ngăn kéo hoặc popover tương ứng. Nút quay lại của trình duyệt phải đúng.

## Màu và chữ

- Chỉ dùng token của preset qua class Tailwind (`bg-background`, `bg-card`, `bg-muted`, `text-muted-foreground`, `border-border`, `bg-primary`...). Không viết hex mới trong component.
- Vàng (`primary`) chỉ cho **một** nút chính mỗi màn hình (Export) và chấm báo "New". Trạng thái chọn dùng `foreground` (đen ở sáng, trắng ở tối).
- **Ngoại lệ đã chốt:** màu của chính gradient (ô màu, vòng màu, thanh dải, ảnh xem trước) là dữ liệu người dùng, gắn bằng `style={{ background: hex }}`. Chữ trên ô màu nằm trên lớp nền mờ và chọn trắng hoặc đen bằng `wantsLightText()`. Vòng màu và tay nắm dải màu viết trong `globals.css` (`.stage-ring`, `.ramp-handle`); không đặt class tên `ring` (trùng utility của Tailwind).
- Tương phản tối thiểu 4.5:1 cho mọi chữ. `--muted-foreground` ở chế độ sáng đã đậm hơn preset (0.51 thay vì 0.556) để đạt 4.5:1 trên `--muted`. Không làm nhạt chữ bằng `opacity`.
- Chữ tiếng Anh viết một kiểu, như CSS, Tailwind và Figma: color, gray, center, license (không colour, grey, centre, licence), cả trong file người dùng tải về. ESLint chặn kiểu kia trong chữ hiển thị; tên trong mã (`colours`, `ColourInput`) giữ nguyên. Ô tìm kiếm nhận cả hai cách gõ (`plain` trong `src/lib/fields.ts`).
- Font Inter. Cỡ chữ: 12 đến 13px cho nhãn, 14px nội dung, 15 đến 24px tiêu đề. Viết bằng rem (`text-xs`, `text-[0.8125rem]`), không px, để theo cỡ chữ người dùng đặt trong trình duyệt. Bề rộng cột, icon và mốc `max-[...]` cũng vậy; px chỉ cho viền, bo góc và khoảng cách nhỏ. Mã và mã màu dùng `font-mono` (font mã của máy). Ô nhập chữ trên màn hình cảm ứng luôn 16px (`globals.css`), nhỏ hơn thì iPhone phóng to cả trang.

## Thành phần

Class dùng chung ở `src/lib/ui.ts`, phần chỉ công cụ cần (bố cục, hàng nút dưới đáy) ở `src/lib/ui-tool.ts`. Component shadcn ở `src/components/ui/` (Dialog, Popover, Tabs, Slider, Sonner); thêm bằng `npx shadcn@latest add`, rồi thay icon Lucide bằng `<Icon>` và đổi chỗ dùng vàng (`bg-primary`) sang `foreground` nếu không phải nút chính.

| Việc | Dùng |
|---|---|
| Hành động chính (Export) | `btnPrimary` |
| Dẫn từ một công cụ tới Design kit | `InKit` (`tool-notes.tsx`), dòng cuối dưới mục Export; câu khác thì `ToKit` |
| Hành động phụ (Save, Share, Saved) | `btn` |
| Nút chỉ có icon | `iconBtn` + `aria-label` |
| Lọc nhóm, tab điện thoại | `chip(on)` + `aria-pressed` |
| Thông báo ngắn | `toast()` của Sonner, luôn nằm trên thanh hành động, rộng vừa bằng chữ. Trên máy tính cũng không che nút: thanh có nút ở mép dưới khung hình mang `data-low`. Chỉ cho việc **không nhìn thấy** trên màn hình (đã lưu, đã copy, bị từ chối) hoặc có nút bấm. Thay đổi dễ bấm nhầm (Shuffle, Tidy, Reset sliders, xoá màu, đổi palette, xoá bản lưu) có nút Undo trong toast |
| Việc vừa làm đã hiện ngay trước mắt (thêm ảnh, mở font) | `say()` (`src/lib/say.ts`): chỉ đọc cho trình đọc màn hình, không che gì |
| Dòng dưới nút chọn file | `AboutFile` (`tool-shell.tsx`): tên và cỡ file, lời kéo thả tự ẩn trên màn cảm ứng |
| Hộp thoại | `Dialog` shadcn (`src/components/ui/dialog.tsx`). Export là hộp thoại 3 tab Image / Video / CSS (`export-dialog.tsx`) |
| Chọn màu | `ColorPicker` trong Popover, mở từ ô màu ở Inspector hoặc bấm (không kéo) vòng màu trên canvas: vùng bão hoà/độ sáng (phím mũi tên), thanh hue, ô hex, ống hút màu (Chrome, Edge), màu gần đây (`gs-recent-v1`) |
| Thanh trượt | `Slider` trong `inspector.tsx` (shadcn, có số bên phải, nhấp đúp để về mặc định, Shift + mũi tên bước 10%) |
| Thời gian của video | `<input type="range">` với class `time` và biến `--at` (0 đến 1): thẻ gốc của trình duyệt vì phải chạy theo từng khung hình, dáng như `Slider` |
| Mã màu | `ColourInput` (`src/tools/color-converter/colour-input.tsx`): nhận mọi cách viết |
| Lưu file | `saveBlob`, `canvasBlob`, `fileSlug` trong `src/lib/save.ts` |
| Chia sẻ file trên điện thoại | `ShareButton`; với video, GIF: `sayMade(lời, file)` (`src/lib/share-files.ts`) |
| Thông báo có nút (Undo, Open Saved) | `toastWith(lời, tên nút, việc)` (`src/lib/toast-with.ts`), không viết `action` trong `toast`: ESLint chặn |
| Tắt một nút | `<button {...off(khi)}>` (`src/lib/off.ts`), không dùng `disabled`: nút tự tắt sau cú bấm (Undo ở bước cuối, Download lúc đang làm file) sẽ làm bàn phím rơi về đầu trang. ESLint chặn. Màu khi tắt: `aria-disabled:` |
| Thứ kéo bằng chuột và di bằng phím mũi tên (vòng màu, tay nắm, khung, điểm trên bảng màu) | `{...movable(tên, vị trí, 0..100, có cả lên xuống)}` (`src/lib/movable.ts`): một `slider`. Trình đọc màn hình giữ phím mũi tên lại khi đứng trên `button` hay `group`, chỉ trao cho `slider`, và tự đọc vị trí mới. Lúc bấm: `if (e.button) return`; lúc di: `letGo(e)` thì buông |
| Lời của nút đang chạy ("Exporting 12%") | `<Doing text>` (`src/components/doing.tsx`): con số không nằm trong tên nút, trình đọc chỉ nghe mỗi 25% |
| Ô đánh dấu | `checkbox` trong `src/lib/ui.ts`, hoặc `Check` (có chú thích) trong `choices.tsx` |
| Ô số | `NumberField` (`src/components/number-field.tsx`): nhận dấu phẩy thập phân, phím mũi tên tăng giảm (Shift: gấp mười), giữ chữ đang gõ cho tới khi rời ô |
| Icon | `<Icon name>` từ `src/components/icon.tsx` (sprite [HL] Icons) |

## Trợ năng

- Mọi phần tử bấm được là `button` hoặc `a`, có chữ hoặc `aria-label`. Kích thước chạm tối thiểu 36px trên máy tính, 44px cho thanh hành động điện thoại.
- Trang được dịch: mã và giá trị (`font-mono`, `select-all`, `pre`) có `translate="no"` (`e2e/axe.ts` canh). Vùng, danh sách hay nhóm có nội dung đến sau thì lấy tên qua `aria-labelledby` từ tiêu đề có sẵn hoặc `<span id hidden>`: Chrome đã dịch một `aria-label` thì không đọc lại bên trong nó nữa.
- Chữ viết từ phải (Ả Rập, Do Thái, Ba Tư): chữ của người dùng hiện trên hình xem trước có `dir="auto"`; ô nhập, mã, số và nút tự theo chữ đầu của nó (`unicode-bidi: plaintext` trong `globals.css`). Thứ đo từ mép trái (thanh trượt, canvas, SVG, mã) luôn `direction: ltr`. Phím tắt so bằng `letterOf(e)`, không bằng `e.key`; số người dùng gõ đọc qua `inLatin` (`src/lib/typed.ts`).
- Vòng màu và tay nắm thanh dải di chuyển được bằng phím mũi tên (Shift để bước lớn), cả khi trình đọc màn hình đang bật (`movable`).
- Bàn phím không bao giờ rơi về đầu trang: thứ đang đứng mà biến mất (xoá một màu, đổi kiểu xem) thì `keepPlace` (`src/lib/keep-place.ts`) đưa sang thứ cùng tên hoặc thứ kế bên. Khung cuộn được phải có tên, vì Firefox dừng phím Tab ở đó.
- Chữ trong `<output>` hay `role="status"` đứng trong một phần tử con (`<span className="block">`), và `<output>` không đặt tên: không thì Orca đọc cả trang mà chỉ nói "status bar" ở đó (`e2e/axe.ts` canh).
- Thanh trượt đếm bằng số nguyên (`slider-row.tsx`). Bước như 1/370 không viết đúng được bằng số thập phân: Firefox coi giá trị là sai, và trình đọc nói "invalid entry" sau mỗi số. Bước 0.01 hay 0.05 thì không sao.
- Cỡ chữ lớn đặt trong trình duyệt (24px): mọi chữ lớn theo, không có gì bị cắt hay tràn ngang ở 375px (`e2e/a11y-text-size.spec.ts`, mọi công cụ và mọi trang con). Chữ mẫu để xem một cỡ cũng viết bằng rem, như CSS xuất ra. Lưới một cột trên điện thoại ghi rõ `grid-cols-1`, nếu không một từ dài sẽ kéo cả trang rộng ra. Màn rất hẹp dùng `max-[20rem]`.
- Tôn trọng `prefers-reduced-motion`: tắt chuyển động trang trí (mờ dần khi đổi kiểu, thẻ chạy khi rê chuột). Canvas chỉ chuyển động khi người dùng bật Motion.
- Chuyển động: đổi kiểu thì canvas mờ dần 200ms; rê chuột vào thẻ kiểu (Studio) hoặc thẻ Gallery thì thẻ chạy, dùng chung một canvas WebGL cho cả trang (`live-preview.tsx`).

## Kiểm tra mỗi lần đổi giao diện

- Chụp 375px và 1280px, sáng và tối, cả 3 trang, ngăn kéo Saved và popover What's new; ở 375px xem cả 3 tab của Studio.
- Điện thoại xoay ngang (740x360, variant `side` trong `globals.css`): ảnh bên trái, tab và bảng bên phải. Bố cục dùng chung ở `layout` trong `src/lib/ui-tool.ts`. Khung vẽ cần từng điểm chiều cao: ở công cụ gradient hàng tên, Undo và Redo nằm trong thanh hành động ở đáy. `e2e/phone.spec.ts` mở từng tab của mọi công cụ ở 375px và kiểm tra núm thanh trượt.
- Phóng to 200 đến 400% (640x292, 427x195, 320x256): nhỏ cả hai chiều thì variant `tiny`, không gì dính, popover nằm sát đáy và tự cuộn. Thứ gì mới mà dính vào mép thì không được che nút đang có bàn phím: `e2e/a11y-zoom.spec.ts`. Khung vẽ thấp thì bớt dòng phụ bằng container query (`[@container_(max-height:5rem)]:hidden`), không đặt `min-h` cho hình mẫu.
- Màn hình dày điểm ảnh: canvas xem trước nét ở `deviceScaleFactor` 2 (`e2e/sharp.spec.ts`), ảnh trên trang đủ gấp đôi bề rộng nó hiện.
- Bàn phím và tên gọi: `e2e/keys.spec.ts`. Nghe thật bằng Orca và Firefox: xem mục "Nghe bằng trình đọc màn hình" trong `docs/nhat-ky.md`.
- axe-core trên 3 trang, ngăn kéo Saved và popover What's new ở 4 tổ hợp trên, từng tab Studio ở 375px, bảng chọn màu và 3 tab Export: 0 lỗi. Đã tự động trong `e2e/a11y.spec.ts`, chạy ở CI (job `e2e`).
