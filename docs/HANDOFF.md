# HANDOFF

Tình trạng hiện nay và việc tiếp theo. Chuyện đã làm và vì sao nằm ở `docs/nhat-ky.md`: tìm theo tên công cụ khi sắp sửa công cụ đó, không cần đọc hết. Xong một việc thì ghi một đoạn vào nhật ký; ở đây chỉ sửa tình trạng, để file này luôn đọc hết trong một phút.

## Tình trạng (26/12/2026)

- **Sản phẩm:** 27 công cụ, 34 kiểu gradient, 268 trang trong sitemap. Miễn phí, MIT, repo Public.
- **Đang chạy** trên https://healingstudio.vercel.app: commit `7654a8f` (tới PR #145), deploy 24/12: bản 3.3 trong What's new.
- **Trên `main`, chưa deploy:** công cụ mới Transparent background và ba trang của nó, mười ba trang của Image compressor (có HEIC, AVIF, JFIF, PNG, WebP sang JPG và JPG, WebP sang PNG), ảnh AVIF cho màn hình HDR ra đúng độ sáng ở mọi trình duyệt, màu nền của JPG về đúng màu đã chọn, nén lần hai không mất thêm, một ảnh ra nhiều bề rộng kèm mã `srcset`, nút Copy ở mọi khối mã trên các trang con, ảnh HEIC của iPhone mở được ở mọi công cụ (Chrome, Edge, không chỉ Safari), màu mạnh (Display P3) giữ nguyên khi nén, chọn được thông tin nào ở lại trong ảnh (ngày chụp, nơi chụp), mỗi cú bấm là một bước Undo, trang nhẹ hơn và không còn dùng bộ xử lý ảnh của Vercel, công cụ chạy tiếp khi trình duyệt dịch trang (bản đang chạy thì dừng hẳn), công cụ mở từ link trong app LinkedIn, Facebook, Zalo nói trước là file có thể không lưu được, cỡ và trang mẫu cho ảnh Product Hunt, mã QR dạng SVG không còn thành ô đặc khi logo có stylesheet riêng (bản đang chạy bị), file SVG mở đúng màu, chữ và font của chương trình vẽ, ảnh chụp cả trang web dài hiện thành một màn hình trong khung, trình duyệt chống theo dõi (LibreWolf, Tor) không còn lưu ra ảnh sọc mà nói trước và chỉ cách cho phép, mọi công cụ dùng trọn được bằng bàn phím, trình đọc màn hình và khi phóng to 400%, khung xem trước nét trên màn hình dày điểm ảnh, ảnh mẫu đúng loại ở Mockup studio và Showcase video, Ctrl+S giữ lại bản đang làm, có dấu hiệu đang tải khi mạng yếu: bản 3.4 trong What's new (ngày của bản này sửa thành ngày deploy). **Đã rà soát lần cuối ngày 26/12, sẵn sàng publish**: chỉ chờ Linh bảo deploy.
- **Chế độ tự động** (Linh duyệt 22/12): Claude tự duyệt đề xuất và làm liên tục, mỗi đợt một PR. Vẫn hỏi trước khi: deploy, đổi stack, đổi cấu trúc dữ liệu, xoá tính năng, làm đổi ảnh người dùng đang làm dở, nối tới máy chủ khác.
- **Tên miền riêng:** Linh để sau. Không nhắc lại cho tới khi Linh nói.

## Chờ Linh trả lời

- Căn đều hai dòng tiêu đề trên ảnh (Screenshot studio, video): cân hơn, nhưng đổi chỗ xuống dòng của ảnh đang làm dở.
- Chạy được khi không có mạng (service worker), giao diện tiếng Việt: hai việc lớn, chỉ làm khi Linh muốn.

## Chưa thử thật

- Điện thoại, máy tính bảng, Safari trên iPhone: danh sách 15 phút ở `docs/kiem-tra-dien-thoai.md`.
- Phóng to bằng Ctrl + trong trình duyệt thật, và kính lúp của Windows: mới đặt cửa sổ nhỏ đúng bằng cỡ đó. MacBook Retina và laptop Windows đặt 125% thật: mới giả lập bằng Chromium.
- Trình đọc màn hình: đã nghe hết bằng Orca với Firefox; chưa thử NVDA, JAWS, VoiceOver, TalkBack. Giao diện tương phản của Windows thật. Bàn phím Nga, Ả Rập, Nhật... đã bấm thật trên Linux; chưa thử bộ gõ thật của Windows, macOS và điện thoại.
- Máy in thật, và hộp in của Safari và Firefox: mới thử file PDF của Chromium.
- Icon trong Xcode (`AppIcon.appiconset` viết theo mẫu của Capacitor và Flutter) và Android Studio (đã qua `aapt2`, công cụ build của nó), mã SwiftUI của Easing, nghe âm thanh của UI sounds bằng tai.
- Mã QR: máy ảnh của iPhone và Android (mới đo bằng sáu bộ đọc mã nguồn mở), Wi-Fi, danh bạ và lịch trên máy thật, SVG trong Illustrator; tấm thẻ in ra giấy, in từ iPhone; trang quét mã bằng máy ảnh thật (mới thử bằng máy ảnh giả của Chromium và đoạn phim vẽ trên canvas); bề rộng của trang cỡ in từ khoảng cách thật, trang kiểm tra mã với mã tự in; PDF và EPS trong Illustrator, InDesign và ở nhà in; mã rách, bẩn thật chụp bằng điện thoại.
- Ảnh HEIC trong Chrome và Edge thật (Windows, Mac, Android) và trên iPhone, kể cả dòng tự thử ở trang `heic-to-jpg`: ở đây mới thử bằng WebKit và bằng khung hình giả lập trong Chromium.
- Image compressor: ảnh 48 MP, bộ nhớ của điện thoại khi nén nhiều ảnh lớn một lúc.
- Transparent background: chữ ký thật chụp bằng điện thoại, logo JPG thật lấy từ email hay Zalo (mới đo bằng ảnh tự vẽ có đáp án).
- Video MP4 xuất ra: đăng lên X, LinkedIn, Facebook và mở bằng trình phát của Windows. File dùng đủ dải sáng 0 đến 255 và có ghi rõ điều đó (đo trên Chromium ở đây); nơi nào bỏ qua ghi chú này thì hình đậm hơn một chút.
- Nút Dịch của Chrome, Edge, Safari và Firefox thật: mới thử bằng script dịch của Google (cả sang tiếng viết từ phải) và ba cách dịch viết lại theo mã nguồn (mục 29 của danh sách trên).
- LibreWolf, Tor Browser, Brave và cửa sổ riêng tư của Safari thật: mới thử bằng Firefox bật cùng cài đặt, và bằng nhiễu giả lập theo mã nguồn (mục 30 của danh sách trên). Tiện ích Dark Reader thật: mới thử bằng thư viện của nó.
- Trình duyệt nhúng trong app LinkedIn, Facebook, Zalo...: dòng nhắc ở đầu công cụ viết theo tài liệu và user agent giả; chưa mở trong app thật (mục 28 của danh sách trên).
- Đoạn CSS theo Dynamic Type ở trang `/tools/type-scale/ios-font-sizes`: cần một chiếc iPhone đổi cỡ chữ trong Cài đặt.

## Việc tiếp theo

1. Linh đã chốt (25/12): làm xong phần đang làm, rà soát lần cuối, rồi publish. Phần của Claude đã xong; còn chờ Linh bảo deploy, rồi `npm run check:live` và Lighthouse. Linh tự sửa mục About của repo trên GitHub (địa chỉ web còn là địa chỉ cũ, chưa có mô tả và topics). Bài đăng, ảnh, video và lịch cho ngày ra mắt nằm ở trang riêng "Bộ ra mắt Healing Studio" trong Artifacts của Linh, không ở repo. Hai tuần đầu sau khi publish: chỉ sửa lỗi người ta báo. Các mục dưới đây chỉ bắt đầu sau khi publish.
2. Các trang đổi loại file còn lại, thêm vào `src/components/compressor-kinds.tsx`: sang WebP, sau khi có bộ ghi WebP riêng vì Safari không ghi được; JPEG XL sang JPG; đường từ công cụ khác sang (`handOffImage`). Sau đó một công cụ cắt và đổi cỡ ảnh (ảnh thẻ, mạng xã hội), một công cụ cho file SVG (dọn, thu nhỏ, xuất React và CSS).
3. QR codes: trang kiểm tra tự chụp thử mã nhiều lần rồi nói đọc được mấy lần; đặt mã lên ảnh của mình rồi tải cả ảnh về; PDF trong file ZIP của trang bulk; mã thanh toán (VietQR, SEPA). PDF cho nhà in ở Waves and blobs và Patterns, dùng lại `print-files.ts`; các trang CSS gradient còn lại (SVG, OKLCH, linear, radial, conic, fade); Design kit thêm theme cho Ant Design và Chakra UI; Color scales xuất ảnh bảng màu; trang chủ nhắc lại công cụ dùng gần đây.
4. Đầu tháng 1: xem mục Hiệu suất trong Search Console để biết người ta tìm gì, rồi chọn trang và kiểu gradient làm tiếp (có hẹn giờ 5/1/2027).
5. Có issue mới trên GitHub thì đọc ở đầu phiên.

## Dễ vấp

**Dữ liệu và bản nháp**
- Công cụ mới giữ cài đặt bằng `useDraft` (`src/state/draft.ts`): lưu nháp, undo, nhiều tab, link mở đè lên việc đang làm, bộ nhớ đầy đều đã lo ở đó. Đừng `useState` cộng `writeStored`. Lựa chọn không thuộc bản vẽ (kiểu file): `useChosen` (`src/state/chosen.ts`).
- Kéo bằng chuột: lúc thả tay thì đọc chỗ cuối từ ref, không từ state. Lần di cuối có thể chưa được vẽ lại. Chỉ nút trái mới nắm (`e.button`), và lần di nào không còn nút thì buông (`letGo`, `src/lib/movable.ts`): menu chuột phải trên Mac và Linux nuốt mất `pointerup`. Test: `e2e/drag.spec.ts`.
- Việc phải chờ (mở ảnh, máy ảnh, đọc file) xong thì hỏi lại kết quả còn cần không rồi mới cho hiện: việc bắt đầu trước có thể xong sau. Chỗ giữ một ảnh: `useNewest`; giữ nhiều ảnh: `useInTurn` (`src/state/newest.ts`).
- Hàm kiểm tra dữ liệu ngoài: xét `typeof` trước regex; giá trị là khoá của một object thì `Object.hasOwn`, không `in`. Trường mới luôn tuỳ chọn để bản cũ đọc được. Chữ tự do từ link mà đi vào mã xuất ra thì phải là một dòng ngắn, đã bỏ xuống dòng (`isDesign`).
- Người dùng vừa làm gì thì kết quả phải ở trong màn hình, kể cả trên điện thoại (`e2e/newcomer.spec.ts`). Đã thấy rồi thì dùng `say()`, không dùng toast. Màn hoặc bảng thay nhau ở một chỗ: `src/state/places.ts`, mỗi màn cuộn riêng có `key` riêng.
- Thông báo có nút (Undo, Open Saved, Share) đi qua `toastWith` (`src/lib/toast-with.ts`): Sonner giữ 100 thông báo cuối, và hàm của nút giữ theo cả ảnh của lúc đó (`e2e/memory.spec.ts` canh).
- `Slider`: `steps` không mịn hơn mức công cụ làm tròn, nếu không phím mũi tên đứng yên.
- Thứ chỉ hiện sau khi tính xong thì đặt ở cuối bảng, hoặc giữ sẵn chỗ: hiện ở giữa là đẩy nút người ta sắp bấm. Thứ trượt vào đè lên trang thì để cú bấm đi xuyên qua trong lúc trượt (`arriving` trong `globals.css`).
- Trình duyệt dịch trang thì lấy mẩu chữ của React ra khỏi trang: `src/lib/translated.ts` lo, test ở `e2e/translated.spec.ts`. Mã và giá trị có `translate="no"`. Vùng có nội dung đến sau thì đặt tên bằng `aria-labelledby`, không bằng `aria-label`, nếu không Chrome không dịch nội dung đó.
- Thứ gì thêm vào `layout.tsx` cho mọi trang thì đặt trong `Extras` (`src/components/extras.tsx`): `error.tsx` chỉ lo phần trang, một lỗi ở khung ngoài làm mất cả trang.
- Đọc và viết màu (hex, OKLCH, P3, SwiftUI...): `read` và `write` trong `src/tools/color-converter/convert.ts`, đã so với trình duyệt; đừng viết thêm một bản nữa. Tương phản: `src/tools/contrast-checker/contrast.ts`. Mọi màu trong một đoạn chữ: `coloursIn` (`stylesheet.ts`). Cỡ chữ co giãn: `clampOf` (`src/tools/type-scale/scale.ts`). Mọi cỡ chữ trong một file: `readSizes` (`type-scale/stylesheet.ts`); px sang rem cho cả file: `convertUnits` (`type-scale/css-units.ts`).
- Gradient trong CSS: đọc bằng `readGradient`, viết bằng `imagesOf` (`src/tools/css-gradient/`). Ba trình duyệt không trộn màu giống nhau khi có màu xám (OKLCH) hoặc màu trong suốt; hai hàm này đã lo.
- Trang con của công cụ: ghi vào `PAGES` trong `src/data/examples.ts` là có sitemap, link và 404 cho tên lạ (`src/proxy.ts` đọc từ đó). Ba lối đi sang trang của công cụ khác, trang nào cũng phải có: `src/data/also.ts`. Nhiều máy tính nhỏ dưới một route `[slug]` thì mỗi cái một `dynamic()` trong file `'use client'` (mẫu: `src/tools/css-gradient/makers.tsx`), không thì trang nào cũng tải cả loạt. Khung chung của các máy tính nhỏ (bảng mẫu, thanh trượt, link sang công cụ kèm cài đặt): `src/components/maker.tsx`, ô màu ở `hex-field.tsx`, khối mã ở `code-output.tsx`. Ô nhập nào cũng qua `useEarlyText` (`src/lib/fields.ts`), không thì chữ gõ lúc trang chưa tải xong bị mất (`e2e/early.spec.ts` canh). Mã viết tay in trên trang thì thêm vào test dán thử (`e2e/shape-pages.spec.ts`).

**Vẽ và xuất file**
- Khung xem trước là canvas: cỡ lấy từ `useSharp` (`src/state/sharp.ts`), đừng đặt một cỡ cố định, không thì mờ trên màn hình 2x. Test đọc điểm ảnh của nó thì đọc theo tỉ lệ bề rộng, vì cỡ đổi theo màn hình.
- Safari: không có `ctx.filter` (làm mờ bằng `drawBlurred`, `src/lib/blur.ts`), không tạo được WebP (`src/lib/image-formats.ts`).
- Đọc lại từ canvas (`getImageData`, `readPixels`, `captureStream`, ghi ảnh) ở chỗ mới: gọi `mustRead()` (`src/lib/reads.ts`) trước khi làm ra file, và báo lỗi qua `whyFailed`. Vài trình duyệt trả về toàn nhiễu cho tới khi người dùng cho phép. Không gọi lặp đi lặp lại: làm vậy đóng mất câu hỏi của Firefox. Cỡ lớn nhất của WebGL: hỏi `Renderer.room`, không đọc `MAX_RENDERBUFFER_SIZE`.
- Vẽ ảnh của người dùng: `drawPicture` (`src/lib/draw-picture.ts`), không `drawImage`. Firefox chỉ đọc 4 điểm ảnh cho mỗi điểm vẽ ra, nên ảnh thu nhỏ hơn một nửa thì thủng nét; Chrome cũng vậy khi nguồn là canvas.
- SVG của người dùng luôn qua `loadImageFile`: nó giữ màu và font của chương trình vẽ, và luôn mở theo giao diện sáng. Đưa ảnh hay logo của họ vào một file SVG thì qua `insideSvg()` (`src/lib/inside-svg.ts`), không thì stylesheet của logo tô cả phần xung quanh. Đưa mã SVG vào trang thì đọc bằng `DOMParser`, không `innerHTML`; chữ người dùng vào file SVG thì qua `escaped` (`src/tools/qr-code/svg.ts`), vì có ký tự làm file không mở được.
- File SVG tải về phải mở được ở phần mềm khác, không chỉ trình duyệt: `xlink:href` chứ không `href` (Inkscape 1.2, Batik), không SVG lồng trong SVG (Qt), không `pathLength`. Cách thử: nhật ký, "File SVG mở được ở phần mềm khác".
- Ảnh chụp cả trang web (cao hơn 2,7 lần bề rộng, `isPage` trong `src/tools/screenshot/compose.ts`): khung hiện một màn hình, không co cả ảnh thành dải mảnh.
- Chữ trên canvas: `src/lib/text.ts` (`useCanvasFont`, `loadCanvasFont`, `fitText`, `fillLine`, cắt chữ bằng `pieces` và `split`), không thì tiếng Việt lẫn font.
- Canvas WebGL giữ lâu phải dùng `whenLost` (`src/lib/context-loss.ts`); máy không có WebGL thì hiện `NO_WEBGL`.
- Ảnh HEIC: `src/lib/heic/` mở bằng bộ giải mã phim của máy, luôn trong worker. Chỉ gọi `loadImageFile` (trên trang) hoặc `heicToPng` (trong worker). Nút chọn ảnh: `accept={IMAGE_ACCEPT}` trong công cụ, `useImageAccept()` trên trang tĩnh; đừng gõ tay danh sách loại file.
- Mã tải khi cần có thể không tới (mạng yếu, tab mở từ trước lần deploy): `src/lib/not-loaded.ts`. Nền của một hình: `useStill` (`src/state/still.ts`), `undefined` là đang vẽ, `null` là không có.
- Canvas mà ảnh của nó đi sang worker (`createImageBitmap`) phải xin context với `willReadFrequently: true`, không thì WebKit trên Linux sập (`e2e/downloads.spec.ts` canh).
- Vòng lặp dài trên trang nghỉ bằng `breathe()` (`src/lib/breathe.ts`), không bằng `setTimeout`: tab bị tab khác che thì bộ hẹn giờ chỉ chạy mỗi giây một lần, và `requestAnimationFrame` đứng hẳn. Test: `e2e/behind.spec.ts`.
- Việc vẽ nặng hơn khoảng 30 ms trên máy cloud thì cho vào worker, có đường lui vẽ trên trang (mẫu: `src/tools/image-effects/draw.ts`; ảnh nhỏ của gradient: `drawPictures` trong `src/engine/thumbs.ts`). `useEffect` sau một cú bấm chạy trước khi màn hình vẽ lại, nên không giúp gì.
- Nhiều lớp SVG chồng nhau mà mép cùng nằm trên một hàng: màu lớp sau lộ ra thành vệt mảnh khi hàng đó rơi giữa một điểm ảnh. Lớp trước phải đi quá mép xa hơn lớp sau (`MORE` trong `src/tools/shape/layers.ts`). Nền của phần trang kế tiếp không che được SVG tràn ra từ phần trước.
- Mã QR: khung xem trước và file cùng đi qua `svgOf` (`src/tools/qr-code/svg.ts`). Ngưỡng cảnh báo trong `check.ts` là số đo, bảng ở nhật ký; muốn đổi thì đo lại, đừng ước chừng. Con số viết trên các trang con lấy từ `src/data/qr-measured.ts`, đừng gõ tay vào câu chữ. Mật khẩu Wi-Fi ở `useState`, không bao giờ vào `Settings`. Tấm thẻ: mọi chỗ vẽ (khung xem trước, SVG, PNG, bản in) theo `cardOf` (`card.ts`), đừng tính vị trí ở nơi khác. In một thứ ra giấy đúng cỡ: mẫu ở `printCards` (`card-files.ts`).
- File cho nhà in: `pdfOf` và `epsOf` (`src/lib/print-files.ts`) nhận các lớp (đường viền SVG và màu), mẫu ở `print-code.ts`. Thứ làm ra file chỉ `import()` khi bấm nút (`make-file.ts`), không nhập thẳng: trang con hết chỗ rất nhanh. Mã bị phủ một phần: `laid` rồi `harmOf` (`harm.ts`), ngưỡng là số đo.
- Đọc mã QR: `scan` (`src/tools/qr-code/scan.ts`, chạy trong worker) và `meaningOf` (`meaning.ts`). Kiểm tra một mã: `factsOf` (`facts.ts`) đo, `checkOf` (`points.ts`) phán, cùng ngưỡng với `check.ts`. Bốn cách nhìn trong `PASSES` (`read.ts`) là kết quả đo; sửa bộ đọc thì chạy `e2e/qr-read.spec.ts` và đo lại (cả thời gian lâu nhất), số trên trang ở `SCAN_READ`, `DAMAGE_READ` và `GONE`. Mã mất một ô góc: `Read.gone` nói ô nào. Ảnh đi từ trang đọc này sang trang đọc kia nằm ở biến `passed` (`scanner.tsx`), không lưu vào đâu. Trang nào có phần nặng của riêng nó thì có thư mục route riêng cạnh `[slug]` (mẫu: `qr-code-scanner`, `bulk-qr-code-generator`): nó không tải phần của trang khác.
- Image compressor: `press` (`press.ts`) là đường đi của một ảnh; JPG và PNG tự đọc và viết, chỉ WebP nhờ trình duyệt. Ảnh AVIF cho màn hình HDR mở qua `openBright` (`bright.ts`), chỉ khi trình duyệt tự mở sai. Đọc điểm ảnh của PNG bằng `readPng`, không qua canvas (canvas làm lệch màu chỗ nửa trong mờ). Các ngưỡng (`LOOK` của từng nút, `WORST`, `WELL`, `WORTH`, và những số trong `soft.ts`, `lostIn`) là số đo bằng SSIMULACRA2 thật, bảng ở nhật ký: đổi thì đo lại, kể cả số in trên các trang con (`src/data/compressor-measured.ts`). Câu nói dưới ảnh ở `words.ts` chỉ hứa điều đã đúng. Thông tin đi theo file: `keptOf` rồi `withNotes` (`notes.ts`), EXIF rút gọn ở `exif.ts`; đừng chép mục EXIF nào có trong `POINTS`. Màu ngoài sRGB: ảnh mở qua `openStrong` (`strong.ts`) giữ nguyên con số, và `wide` mang hồ sơ màu đi tới lúc ghi file; thêm đường ghi file nào thì đưa `notes` qua `withNotes`.
- Transparent background: `cut` (`cut.ts`, nền phẳng), `net.ts` (nền loang), `ink` (`ink.ts`, chữ ký) cùng `lines.ts` là phần tính thuần, chạy trong worker (`desk.ts`). Các ngưỡng là số đo trên 173 ảnh có đáp án: đổi một ngưỡng thì chạy `e2e/transparent-cut.spec.ts` và đo lại, đừng sửa theo một ảnh. Vòng lặp theo số nét phải có giới hạn: ảnh nhiễu cho hàng nghìn nét.
- `<image>` trong SVG không theo `slice` khi ảnh là SVG (Chrome): tự tính khung (`Cover` trong `src/tools/shape/drawn.tsx`). CSS không dừng được `<animate>`: thêm một bản đứng yên trong file (`blobSvg`).
- Lưu và chia sẻ file: `src/lib/save.ts` (ảnh qua `canvasBlob`, không gọi `toBlob`: Chromium để nó chờ tới khi trang rảnh, có lúc 6,7 giây), `src/components/share-button.tsx`.
- `e2e/weight.spec.ts` báo một công cụ nặng lên: thường là một `import` nhỏ kéo theo cả file dữ liệu. Tách hàm đó ra, đừng nâng số. Trang con cũng có mức riêng (65 KB): mỗi loại hình một file viết mã thì trang chỉ lấy file nó cần (mẫu: `code-*.ts` trong `src/tools/shape/`). Phần chỉ hiện trong popover thì tải cùng nó (`bring` của `LazyPopover`). Máy tính nhỏ trên trang con lấy nút từ `choices.tsx`, không từ `tool-controls.tsx` (kéo theo bảng chọn màu và thanh trượt). Trang có ảnh dùng `PicturePage`, trang không có ảnh dùng `TemplatePage`. Ảnh mới của trang phải có bản `*.half.webp` bên cạnh, nếu không chỗ nhỏ để trống: `npm run images -- half` làm những bản còn thiếu.

**CI và máy cloud**
- Đừng đổi tên job `e2e`: ruleset `main` bắt buộc đúng tên đó. File test tên `a11y*` chỉ chạy Chromium, còn lại chạy cả ba trình duyệt. Firefox của Playwright không giả làm điện thoại (`isMobile`) và không cho quyền clipboard: test cần hai thứ đó thì chỉ chạy Chromium, bỏ qua ngay ở `describe`. Dán chữ trong test: `e2e/paste.ts`. Phiên cloud lấy đúng Firefox và WebKit của CI bằng `node scripts/ci-browsers.mjs`, rồi `PLAYWRIGHT_BROWSERS_PATH=node_modules/.cache/ci-browsers xvfb-run -a npm run test:e2e -- --project=webkit --project=firefox` (thiếu `xvfb-run -a` thì Firefox không có WebGL và hơn chục test đỏ).
- Test đi qua nhiều trang: `settled(page)` (`e2e/settled.ts`) trước khi rời trang, không thì WebKit trên Linux thỉnh thoảng sập ("internal error", hoặc bấm link mà đứng yên).
- Hàng nút xếp vừa khít thì chừa ít nhất 8px: máy khác vẽ chữ rộng hơn vài điểm ảnh.
- Lỗi chỉ thấy trên CI mà không rõ vì sao: dựng lại đúng máy của CI (Ubuntu 26.04 và ba trình duyệt của nó, cả Chromium) rồi chạy nhiều lần, `node scripts/ci-machine.mjs --project=webkit <file> --repeat-each 8`, với bản build ở cổng 4173. Bản WebKit cho Ubuntu 24.04 ở phiên cloud không có mọi lỗi của bản đó.
- Test đọc trạng thái ngay sau một cú bấm, một lần kéo hay một lần đổi cỡ cửa sổ thì qua `expect.poll` (Chromium của CI có lúc 0,3 giây sau mới vẽ khung kế tiếp); bấm vào trang tĩnh thì chờ `live(page, …)` trước.
- Vercel Hobby, mỗi tháng cho **cả tài khoản**, kể cả dự án khác: một triệu lượt yêu cầu, một triệu lần chạy hàm (`src/proxy.ts`), 5.000 ảnh qua bộ xử lý ảnh, 50.000 lượt đếm; quá mức thì phần đó ngừng, hoặc cả tài khoản bị tạm dừng. Vì vậy ảnh của trang đi qua `Picture`, link qua `Link` (`src/components/`), và `e2e/requests.spec.ts` đếm số yêu cầu. Xem đã dùng bao nhiêu: https://vercel.com/hoanghuilinhs-projects/~/usage.
- Điều khoản của Vercel (bản 19/10/2026, mục 4 và phần Your Content): Hobby chỉ cho việc cá nhân hoặc phi thương mại, nên trước khi site kiếm tiền (quảng cáo, bán hàng) phải lên Pro. Nội dung của tài khoản Hobby được dùng để huấn luyện AI, trừ khi tắt trong cài đặt của Team: đáng tắt nếu cùng tài khoản có dự án riêng tư.
- Vercel Hobby: 100 lần deploy mỗi ngày cho **cả tài khoản**, kể cả dự án khác. Hobby chỉ nhận commit do Linh làm tác giả (email noreply). Web Analytics gói này chỉ đếm lượt xem trang.

## Khi deploy

Làm theo mục "Deploy khi Linh yêu cầu" trong `CLAUDE.md`. Trước đó: sửa ngày của bản mới nhất trong `src/data/changelog.ts` thành ngày deploy (sitemap lấy ngày đó); bản có số mới thì sửa ở `src/data/version.ts`. Sau đó `npm run check:live` (40 giây: mọi trang trong sitemap, 404, CSP, quyền máy ảnh, mở từng công cụ, bộ đếm không nhận phần sau dấu `#`) và Lighthouse; muốn kỹ hơn thì chạy chính bộ e2e trên bản thật bằng `BASE_URL=https://healingstudio.vercel.app npm run test:e2e -- --project=chromium <file>`; rồi sửa hai dòng "Đang chạy" và "chưa deploy" ở trên, bỏ dấu (*) trong `docs/kiem-tra-dien-thoai.md`.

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
| 21/12 | Tự viết ZIP (không nén), ICO và PNG RGB (`src/lib/files.ts`) thay vì thêm thư viện | Ảnh PNG đã nén sẵn nên ZIP không nén là đủ; mỗi bộ ghi dưới 60 dòng; PNG RGB dùng `CompressionStream` có sẵn của trình duyệt |
| 21/12 | Thêm `mediabunny` (MPL-2.0, tải khi xuất) | Ghép khung WebCodecs thành MP4 và WebM: xuất nhanh hơn thời gian thật, không rơi khung. Linh chọn sau khi được báo giấy phép MPL-2.0 (dùng nguyên được trong dự án MIT; nếu sửa file của thư viện thì phần sửa phải mở). Thay thế MIT là `mp4-muxer` + `webm-muxer` nhưng đã ngừng phát triển |
| 21/12 | Thêm `gifenc` (MIT, khoảng 5 kB, tải khi xuất) | Xuất GIF: giảm màu và nén LZW nhanh, ảnh đẹp hơn tự viết |
| 23/12 | Tự viết bộ mã hoá QR (`src/tools/qr-code/encode.ts`) thay vì thêm thư viện | Cần biết ô nào thuộc khối sửa lỗi nào để tính logo che bao nhiêu; các thư viện không cho biết. 2.136 mã giống hệt thư viện `qrcode`, chữ và số xen nhau thì mã nhỏ hơn |
| 23/12 | Tự viết bộ đọc QR (`src/tools/qr-code/read.ts`, 9 kB nén, tải khi có ảnh cần đọc) thay vì thêm thư viện | `zxing-wasm` nặng 958 kB và CSP không cho WebAssembly; `jsqr` và `qr` đọc kém hẳn ảnh mờ, nghiêng, cong. Trên 3.600 ảnh mới, bản này hơn cả sáu bộ đọc mã nguồn mở ở mọi loại ảnh khó (ảnh tối thì ngang ZXing), không đọc sai chữ nào; bảng ở nhật ký. `BarcodeDetector` có sẵn chỉ ở vài trình duyệt |
| 25/12 | Ảnh của trang là file có sẵn ở hai cỡ, không dùng bộ xử lý ảnh của Vercel (`next/image`) | Gói miễn phí ngừng sau 5.000 ảnh mỗi tháng và để trống ảnh mới; tự làm thì không có giới hạn, trang còn nhẹ hơn. Số đo ở nhật ký, mục Tốc độ |
| 24/12 | Tự viết bộ đọc và viết JPG, PNG (`src/tools/image-compressor/`, `src/lib/deflate.ts`) thay vì thêm thư viện | Các bộ nén tốt chạy trong trình duyệt đều là WebAssembly (MozJPEG 252 kB, OxiPNG 164 kB), CSP không cho. Bản này nén ngang `zopflipng`, hơn `jpegtran`, giống nhau ở mọi trình duyệt, nặng 51 kB (22 kB khi nén) và chỉ tải khi có ảnh |
| 23/12 | Thêm `jsqr` (Apache-2.0, chỉ dùng trong test) | Đọc lại mã bằng chương trình không chung dòng nào với bộ mã hoá của mình |
| 26/12 | Giấy phép của thư viện và font nằm trong một file, `public/licenses.txt`, link ở chân mọi trang | Mã đã nén không mang theo giấy phép nào, mà MIT, Apache-2.0, MPL-2.0 và OFL đều đòi đi kèm bản phân phối. Viết lại bằng `npm run licenses` |
| 11/12 | v2: Next.js 16, Tailwind 4, shadcn (preset `b27MIq36`, Base UI, Neutral, vàng), icon HL thay Lucide | Cần trang SEO, đã ở Vercel, chung stack với Healing Icons. Xem `docs/ke-hoach-v2.md` |
| 11/12 | v2: bố cục 3 cột, vàng chỉ cho nút chính | Chỉnh màu cần nền trung tính; chỉnh màu không phải cuộn qua 34 kiểu |
| 11/12 | Thêm `@playwright/test` (khoá 1.63.0) và `@axe-core/playwright` | Kiểm tra giao diện và a11y tự động trong CI thay cho chạy tay |

## Việc Linh cần làm

- Thử bản thật trên điện thoại theo `docs/kiem-tra-dien-thoai.md` rồi nhắn số mục lỗi.
- Search Console: https://search.google.com/search-console (property `https://healingstudio.vercel.app/`, đã xác minh, đã gửi `sitemap.xml`). Google tự đọc lại sitemap.
- Tên miền riêng (nếu sau này mua): gắn tại https://vercel.com/hoanghuilinhs-projects/healing-studio/settings/domains rồi đổi `SITE_URL` và chuyển hướng trong `next.config.ts`.
- Tên trong LICENSE là "Linh Hoang". Báo Claude nếu muốn đổi.
