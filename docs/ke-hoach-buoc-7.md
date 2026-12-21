# Kế hoạch bước 7: bộ máy chuyển động và video showcase

Trạng thái: **chờ Linh duyệt** (viết 21/12/2026). Đây là bước lớn nhất của v3 (`docs/ke-hoach-v3.md`), cần thêm thư viện nên theo quy trình phải duyệt trước khi làm.

## 1. Mục tiêu

Designer bỏ vào vài ảnh thiết kế (ảnh chụp màn hình, mockup, ảnh từ các công cụ khác) và nhận về một video ngắn đẹp để đăng: chuyển cảnh mượt, nền gradient chuyển động, chữ hiện dần. Xuất MP4 (đăng X, LinkedIn, Instagram), WebM và GIF (chèn vào README, Notion, email).

Bộ máy chuyển động làm một lần, dùng lại cho bước 8 (video thương hiệu từ logo SVG) và cho các công cụ cũ (ví dụ app icon có hiệu ứng, Screenshot studio xuất video).

## 2. Cái đã có

- Video từ canvas qua `MediaRecorder` (`renderVideo` trong `src/engine/renderer.ts`): ghi **theo thời gian thật** (6 giây video mất 6 giây), WebM trên Chrome, MP4 trên Safari, sửa thời lượng WebM bằng `fix-webm-duration`.
- Nền gradient chuyển động bằng chính renderer WebGL.
- Phần vẽ ảnh, khung trình duyệt, khung điện thoại, chữ (`src/tools/screenshot/compose.ts`), tải file, chuyển ảnh giữa công cụ, khung giao diện.

## 3. Đề xuất kỹ thuật

### 3.1 Mô hình dữ liệu

Một video là JSON, lưu được, kiểm tra được bằng hàm `isMotion` như các công cụ khác:

```ts
interface Motion {
  size: 'landscape' | 'square' | 'story';   // 1920x1080, 1080x1080, 1080x1920
  fps: 30 | 60;
  bg: string;                              // id nền gradient (BACKGROUNDS), chuyển động theo thời gian
  scenes: Scene[];                         // nối tiếp nhau
}
interface Scene {
  duration: number;                        // giây
  template: TemplateId;                    // cách ảnh xuất hiện và chuyển động
  image: number;                           // chỉ số ảnh trong danh sách ảnh đã thêm (ảnh không lưu)
  title?: string; subtitle?: string;
  frame: 'none' | 'browser' | 'phone';
  transition: 'cut' | 'fade' | 'slide' | 'zoom';
}
```

Mỗi template là một hàm thuần `(t: 0..1, scene, art) => vẽ lên canvas 2D`, dùng hàm easing chung (`easeOutCubic`, `easeInOutQuart`, spring). Không có trình soạn keyframe tự do ở bước này: template quyết định chuyển động, người dùng chọn template, ảnh, chữ, thời lượng. Trình soạn keyframe để dành khi có nhu cầu thật.

### 3.2 Template đầu tiên (5 cái)

| Template | Chuyển động |
|---|---|
| Rise | Ảnh trượt lên, mờ dần hiện ra, bóng to dần |
| Ken Burns | Phóng to chậm và lướt nhẹ |
| Scroll | Ảnh chụp trang dài cuộn trong khung trình duyệt hoặc điện thoại |
| Tilt | Ảnh nghiêng 3D nhẹ rồi về thẳng (biến đổi phối cảnh giả bằng 2D) |
| Title card | Chỉ chữ trên nền gradient, chữ hiện từng dòng |

### 3.3 Xuất video: đổi sang dựng từng khung hình

Ghi theo thời gian thật có hai nhược điểm: máy yếu thì giật khung, và phải chờ bằng đúng độ dài video. Đề xuất dựng **từng khung hình** rồi ghép:

- **WebCodecs `VideoEncoder`** (Chrome, Edge, Safari 16.4+, Firefox 130+): mã hoá H.264 hoặc VP9 nhanh hơn thời gian thật, khung hình đều tuyệt đối.
- Cần một **bộ ghép file** để đóng gói khung đã mã hoá thành MP4 hoặc WebM. Đề xuất thư viện **`mediabunny`** (MIT, của tác giả `mp4-muxer` và `webm-muxer` gộp lại, không phụ thuộc gì, tải khi xuất). Tự viết bộ ghép MP4 là vài trăm dòng và dễ sai trên từng trình phát, nên không nên tự viết.
- Trình duyệt không có WebCodecs thì quay về `MediaRecorder` như hiện nay.

### 3.4 GIF

- GIF cần giảm màu xuống 256 và nén LZW. Đề xuất thư viện **`gifenc`** (MIT, khoảng 9 kB, nhanh, chạy được trong Web Worker), tải khi xuất.
- Phương án thay thế: tự viết (lượng tử hoá màu và LZW, khoảng 200 dòng). Chậm hơn và ảnh xấu hơn nếu không làm kỹ phần giảm màu.
- GIF giới hạn 15 fps, tối đa 1080 px, kèm cảnh báo dung lượng.

## 4. Các PR

| PR | Việc | Ghi chú |
|---|---|---|
| 7.1 | `src/lib/motion/`: easing, mô hình `Motion`, hàm vẽ một khung tại thời điểm t, 5 template; e2e vẽ khung ở t = 0, 0.5, 1 không trống | Chưa có giao diện |
| 7.2 | Công cụ `/tools/showcase-video`: thêm nhiều ảnh, danh sách cảnh (thêm, xoá, kéo đổi thứ tự), xem trước chạy thật, nền gradient chuyển động | Dùng `ToolLayout` |
| 7.3 | Xuất MP4 và WebM qua WebCodecs + `mediabunny`, quay về `MediaRecorder` khi thiếu; thanh tiến độ, huỷ được | Thêm thư viện 1 |
| 7.4 | Xuất GIF qua `gifenc` trong Web Worker | Thêm thư viện 2 |
| 7.5 | Trang SEO, 3 trang mẫu (product launch, app walkthrough, portfolio reel), ảnh thẻ, vào trang tổng hợp | |

Mỗi PR có e2e và axe như các công cụ trước. Ước lượng: 7.1 và 7.2 mỗi cái một phiên, 7.3 đến 7.5 một phiên.

## 5. Việc chờ Linh quyết

1. **Thêm `mediabunny`** (ghép MP4, WebM) để xuất nhanh và đều khung? Đề xuất: **có**.
2. **Thêm `gifenc`** hay tự viết bộ ghi GIF? Đề xuất: **thêm `gifenc`**.
3. **Bỏ trình soạn keyframe tự do ở bước này**, chỉ dùng template? Đề xuất: **có**, làm sau nếu người dùng cần.
4. **Tên công cụ**: "Showcase video" (đề xuất) hay tên khác.

Linh trả lời "Duyệt kế hoạch bước 7" là làm theo các đề xuất trên.
