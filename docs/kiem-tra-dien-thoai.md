# Kiểm tra trên điện thoại thật

CI chạy trên máy không có GPU, nên các mục dưới đây cần thử bằng tay trên máy thật. Mỗi lần xong, ghi ngày, máy, kết quả vào bảng cuối file, hoặc nhắn Claude số mục bị lỗi để ghi hộ.

Mở https://healingstudio.vercel.app trên điện thoại.

## iPhone (Safari)

1. **Mở trang:** hiện Studio trong khoảng 3 giây, không trắng màn hình. Canvas ở trên, 3 tab Style / Colours / Adjust ở dưới, thanh Save, Share, Export dưới đáy.
2. **Cuộn:** cuộn xuống trong tab Style, canvas và 3 tab vẫn dính ở trên.
3. **Chuyển động:** bấm nút Play trên canvas. Gradient chạy mượt, máy không nóng nhanh. Bấm "Speed" để đổi tốc độ.
4. **Kéo vòng màu:** kéo một vòng trên canvas, vòng theo ngón tay, trang không cuộn theo. Chạm (không kéo) vào vòng: bảng chọn màu mở ra.
5. **Bảng chọn màu:** kéo trong ô màu và thanh màu, gõ một mã hex. Bảng không bị che khuất ngoài màn hình.
6. **Đổi kiểu:** chọn lần lượt Flow, Aurora, Glassy, Skyline, Glint. Kiểu nào trắng hoặc đen thì ghi tên.
7. **Khung:** bấm 1:1 rồi 9:16 trên thanh canvas, canvas đổi đúng hình.
8. **Xuất ảnh:** Export, tab Image, chọn Phone, Download PNG. Ảnh lưu được vào Ảnh hoặc Tệp.
9. **Xuất video:** Export, tab Video, chọn Phone (Seamless loop đang bật), Record video. Chờ 10 giây, file MP4 mở được, có chuyển động; phát lặp lại thì chỗ nối không bị giật.
10. **Chia sẻ:** bấm Share, dán link vào Ghi chú, mở lại: ra đúng thiết kế.
11. **Saved:** bấm Save, rồi mở Saved (icon trên header): ngăn kéo hiện bản vừa lưu, bấm vào là mở lại.
12. **Sáng và tối, các trang khác:** đổi sáng tối; xem Gallery, Palettes, What's new (nút New cạnh logo), và một trang kiểu như https://healingstudio.vercel.app/gradients/aurora-gradient . Chữ không bị cắt, không có chữ trắng trên nền trắng.

## Android (Chrome)

Như trên; mục 9 ra file WebM.

## Kết quả

| Ngày | Máy | Trình duyệt | Lỗi (số mục) | Ghi chú |
|---|---|---|---|---|
| 21/12/2026 | Giả lập iPhone 13 và Pixel 7 (Playwright, không phải máy thật) | WebKit, Chromium | Tab Adjust: thanh trượt mất nút kéo ở mọi kiểu; hộp Export cao hơn màn hình, không bấm được Download | Đã sửa ở PR #40. Finish và PNG 16-bit cỡ Phone chạy đúng. Vẫn cần thử trên máy thật |
| | | | | |
