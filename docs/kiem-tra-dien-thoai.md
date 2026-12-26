# Kiểm tra trên điện thoại thật

CI và máy cloud không có GPU, không có bảng chia sẻ của điện thoại và không có Safari trên iPhone, nên các mục dưới đây cần thử bằng tay. Một máy mất khoảng 15 phút. Xong thì ghi ngày, máy, kết quả vào bảng cuối file, hoặc nhắn Claude số mục bị lỗi để ghi hộ.

Mở https://healingstudio.vercel.app trên điện thoại. Bản deploy 24/12 có đủ mọi mục; mục nào thêm sau đó mà chưa deploy thì có dấu (*).

## A. Công cụ gradient: `/tools/gradient`

1. **Mở trang:** hiện trong khoảng 3 giây, không trắng màn hình. Ảnh ở trên, 3 tab Style, Colors, Adjust ở dưới, hàng nút có Export dưới đáy.
2. **Cuộn:** cuộn xuống trong tab Style, ảnh và 3 tab vẫn dính ở trên. Bấm tab Colors: bảng mở ở đầu; bấm lại Style: về đúng chỗ vừa rời.
3. **Chuyển động:** bấm Play ngay dưới ảnh (bản cũ: trên ảnh). Gradient chạy mượt, máy không nóng nhanh. Bấm Speed để đổi tốc độ.
4. **Kéo vòng màu:** kéo một vòng trên ảnh, vòng theo ngón tay, trang không cuộn theo. Chạm (không kéo) vào vòng: bảng chọn màu mở ra, không bị che khuất ngoài màn hình.
5. **Đổi kiểu:** chọn lần lượt Flow, Aurora, Glassy, Skyline, Glint, Rang, Melt, Kasane. Kiểu nào trắng hoặc đen thì ghi tên.
6. **Xuất video:** Export, tab Video, chọn Phone (Seamless loop đang bật), xuất. File MP4 mở được, phát lặp lại thì chỗ nối không bị giật.
7. **Chuyển ứng dụng:** mở ứng dụng khác một phút rồi quay lại. Ảnh vẫn còn, không đen.

## B. Ảnh của bạn và chia sẻ

8. **Đưa ảnh vào:** Screenshot studio, bấm Add, chọn một ảnh trong Photos. Ảnh hiện trong khung, không bị xoay. Tải lại trang, chạm vào giữa khung trống: cũng mở bảng chọn ảnh.
9. **Chia sẻ:** bấm nút hình hộp có mũi tên lên. Bảng chia sẻ của máy mở. iPhone: chọn Save Image, ảnh vào Photos. Mở lại rồi đóng bảng: không có lời báo lỗi.
10. **Hình nền:** Wallpapers, tab Sizes chỉ chọn sẵn This device, số đo đúng bằng màn hình máy. Chia sẻ, Save Image, đặt làm hình nền: không bị kéo giãn, không phải phóng.
11. **Video:** Showcase video, thêm hai ảnh chụp màn hình: mỗi ảnh hiện ngay khi thêm, có khung điện thoại. Export video. Xong có thông báo kèm nút Share; lưu vào Photos phát được. Xuất thêm một lần, giữa chừng sang app khác vài giây rồi quay lại: số phần trăm đi tiếp và video xem được hết.
12. **Mockup studio:** đổi lần lượt 10 cảnh. Thiết bị nghiêng vẽ đúng, không cảnh nào trống. Thêm một ảnh chụp màn hình của chính máy: chữ sát hai mép còn đủ, và ở cảnh Laptop and phone nó nằm trên điện thoại.
13. **UI sounds:** bấm Tap, Success, Error (iPhone: tắt chế độ im lặng). Nghe rõ, không lụp bụp.
14. **Contrast checker:** chọn On a picture, thêm một ảnh trong Photos, kéo dòng chữ bằng ngón tay. Chữ theo tay, trang không cuộn, con số đổi theo.
15. **Type scale:** tab Text, My font, Open a font file, chọn một file TTF hoặc OTF trong Tệp. Chữ mẫu đổi sang font đó; bấm vào ô tên font, màn hình không tự phóng to. Tab Export, chọn Picture: ảnh hiện ngay dưới, nhấn giữ thì lưu được, nút chia sẻ mở bảng của máy.
16. **Sáng và tối cạnh nhau:** Frosted glass, vuốt ngang trên khung xem trước. Mẫu tối dừng gọn trong khung; vuốt dọc ở đó thì trang vẫn cuộn.

17. **CSS gradient:** kéo một chấm trên thanh màu bằng ngón tay: chấm đi theo, trang không cuộn. Chạm vào chấm: bảng màu mở ngay dưới thanh, vẫn thấy gradient. Kéo vòng tròn trên ảnh: hướng đổi theo. Trang `/tools/css-gradient/gradient-text`: chạm vòng màu, bảng màu của máy mở ra và chữ đổi theo.
18. **Waves and blobs:** chọn Blob, tab Colors, Photo, thêm một ảnh trong Photos: ảnh nằm trong hình giọt. Tab Adjust, It moves: hình chảy đều, không giật. Đổi sang Section divider, It moves: ba lớp sóng trôi, chỗ nối không thấy vết. Trang `/tools/shape/css-blob`: kéo bốn chấm quanh hình bằng ngón tay, hình đổi theo mà trang không cuộn. Trang `/tools/shape/blob-image-mask`: Choose your photo, rồi Download the cut-out: ảnh PNG lưu được, quanh hình trong suốt.
19. **QR codes:** mở `/tools/qr-code` trên máy tính, quét màn hình bằng máy ảnh của điện thoại: kiểu Soft, Liquid, Dots, Rings, rồi một mã có logo của bạn; ghi kiểu nào không nhận. Thử cả Wi-Fi (có mật khẩu thật), Contact và Event: máy hỏi vào mạng, lưu người, thêm lịch, chữ có dấu còn đúng. Rồi bật Card, bấm Print: cửa sổ in của điện thoại có đúng một trang với các tấm thẻ (không phải trang web), đóng lại thì trang vẫn như cũ. Có máy in thì in một tờ nhãn và đo thử: 40 × 50 mm. Trang `/tools/qr-code/whatsapp-qr-code`: gõ số của bạn, quét, WhatsApp mở đúng cuộc trò chuyện với câu chào có sẵn. Trang `/tools/qr-code/wifi-qr-code`: làm mã cho mạng nhà bạn ngay trên điện thoại, đưa cho máy khác quét. Trang `/tools/qr-code/transparent-qr-code`: bấm Your picture, chọn một ảnh trong Photos, chọn A white veil, quét bằng máy khác; kéo xuống phần chọn màu, mã vẫn ở trên cùng màn hình. Trang `/tools/qr-code/qr-code-size`: chọn On a table, tải PNG, in đúng cỡ ghi trong file (5,5 cm), quét từ 40 cm bằng cả máy cũ.
20. **Quét mã:** mở `/tools/qr-code/qr-code-no-expiration`, kéo xuống More QR codes, bấm QR code scanner, rồi Use the camera: máy hỏi quyền (trang có thể tải lại một lần), giơ một mã trước máy ảnh, đọc xong thì chấm báo máy ảnh tắt. Bấm Choose a picture, chụp một mã hơi mờ và nghiêng, rồi chọn một ảnh chụp màn hình có mã. Với mã Wi-Fi: bấm Make it again, công cụ mở ra có sẵn tên mạng và mật khẩu. Trang `/tools/qr-code/qr-code-checker`: chụp một mã đã in quanh bạn, xem khung xanh nằm đúng quanh mã và lời khuyên có hợp lý không. Trang `/tools/qr-code/qr-code-to-vector`: chọn một ảnh mã cũ và mờ, dùng ngón tay kéo mép xanh qua lại trên ảnh, bấm PDF rồi mở file trong Files. Trang `/tools/qr-code/qr-code-error-correction`: chạm lên mã để có vệt mực, vuốt ngang để vẽ một đường, vuốt lên thì trang phải cuộn chứ không vẽ. Trang `/tools/qr-code/damaged-qr-code`: xé một góc của một mã đã in (hoặc lấy ngón tay che một ô vuông góc), chụp lại rồi chọn ảnh, xem có đọc được không; bấm Will others read it? thì ảnh đó phải mở ra ngay ở trang kiểm tra.

## C. Cả trang

21. **Sáng tối:** máy đang ở chế độ tối thì trang mở ra màu tối, đổi ở máy thì trang đổi theo. Thanh địa chỉ cùng màu với đầu trang.
22. **Xoay ngang:** ở một công cụ, ảnh và bảng điều khiển nằm cạnh nhau, không nút nào bị che.
23. **Chữ lớn:** đặt cỡ chữ của trình duyệt lớn hơn (iPhone: nút AA trên thanh địa chỉ). Không chữ nào bị cắt, hàng nút dưới đáy còn đủ.
24. **Link:** ở Shadows, bấm hình dấu trang, Copy link, dán vào Ghi chú rồi mở: ra đúng cài đặt.

## D. Nén ảnh: `/tools/image-compressor`

25. **Image compressor:** bấm Choose pictures, chọn năm ảnh trong Photos. Mỗi ảnh hiện cỡ trước và sau; kéo vạch xanh giữa ảnh bằng ngón tay, bấm vào ảnh để xem ở 100%. Tab Hidden nói nơi và ngày chụp. Bấm nút chia sẻ, Save Image: năm ảnh vào Photos, không bị xoay. Thử thêm một ảnh thật lớn (48 MP nếu máy có). (*) Trang `/tools/image-compressor/remove-exif-data`: kéo vạch xanh trên ảnh bằng ngón tay, bấm Choose pictures, chọn một ảnh: công cụ mở ra có sẵn ảnh đó, ở tab Hidden. (*) Tab File, tích Several widths, for a website: trên ảnh có hàng nút 830 px, 1180 px...; bấm từng nút thì ảnh đổi theo, bấm Download thì được một file ZIP.
26. (*) **Ảnh HEIC, thử trên máy tính hoặc máy Android:** mở `/tools/image-compressor/heic-to-jpg` bằng Chrome, dòng dưới nút vàng phải đổi thành "Tried just now: this browser opens HEIC photos" (Edge và Firefox có thể nói là không, kèm việc nên làm). Gửi một ảnh chụp bằng iPhone sang đó dưới dạng file (tên kết thúc bằng `.heic`), thả vào trang, rồi thả vào `/tools/screenshot`. Ảnh hiện ra trong khoảng một giây, đúng chiều, đúng màu; tải về là file `.jpg`, và thuộc tính của file vẫn có ngày chụp, không có nơi chụp. Thử thêm bằng Edge: nếu không mở được thì trang phải nói rõ là nên dùng Chrome hoặc Safari. Ảnh có màu rực (hoa đỏ, đèn neon) trên Mac hoặc màn hình tốt: kéo thanh so sánh, màu hai bên phải như nhau.
27. (*) **Transparent background:** ký tên bằng bút lên giấy trắng, chụp bằng điện thoại (để cả bóng của tay). Mở `/tools/transparent-background`, bấm Choose picture, chọn ảnh đó: chữ ký hiện trên nền ô vuông, không còn giấy, không còn bóng. Chạm vào một chỗ để bỏ, chạm lại để lấy về; chụm hai ngón để phóng to, kéo để di chuyển. Bấm nút chia sẻ, Save Image, rồi mở trong Photos. Thử tiếp một logo JPG nền trắng lấy từ email hoặc Zalo: viền sạch, không có vệt trắng khi chọn See it on Black. Cuối cùng mở `/tools/transparent-background/transparent-signature` và chọn ảnh chữ ký ngay trên trang đó: công cụ mở ra với chữ ký đã tách xong.
28. (*) **Mở từ link trong app khác:** gửi cho chính mình link `https://healingstudio.vercel.app/tools/wallpaper` qua Zalo, rồi qua LinkedIn hoặc Messenger, và bấm link ngay trong app. Đầu trang có dòng "The Zalo app may not save files". Bấm Download xem file có ra không, bấm menu của app xem có mục mở bằng trình duyệt không, và ghi lại theo từng app.
29. (*) **Dịch trang:** mở `/tools/gradient` bằng Chrome trên điện thoại, chọn Dịch sang tiếng Việt (menu ba chấm), rồi bấm lần lượt Melt, Rang, Silk, thêm một màu. Công cụ chạy tiếp, chữ mới cũng thành tiếng Việt, mã màu giữ nguyên. Trên iPhone làm như vậy bằng Safari (nút AA, Dịch).
30. (*) **Cửa sổ riêng tư của Safari (iPhone hoặc Mac):** mở `/tools/image-compressor` trong một cửa sổ riêng tư, thêm một ảnh trong Photos, so trước và sau. Safari ở đó đổi mỗi điểm ảnh một chút nên trang không được hứa "không mất gì" khi đổi WebP sang PNG, mà phải nói "your browser changes pixels by a hair". Ảnh nhìn vẫn như cũ.
31. (*) **Mã QR danh thiếp tự điền:** mở `/tools/qr-code`, chọn Contact, chạm vào ô First name. Bàn phím gợi ý thông tin của chính bạn (iPhone: AutoFill Contact; Android: tên hoặc địa chỉ đã lưu). Bấm vào gợi ý: tên, điện thoại, email vào đúng ô, mã QR đổi theo. Quét thử bằng máy khác.

## Kết quả

| Ngày | Máy | Trình duyệt | Lỗi (số mục) | Ghi chú |
|---|---|---|---|---|
| 21/12/2026 | Giả lập iPhone 13 và Pixel 7 (Playwright, không phải máy thật) | WebKit, Chromium | Tab Adjust: thanh trượt mất nút kéo ở mọi kiểu; hộp Export cao hơn màn hình, không bấm được Download | Đã sửa ở PR #40. Finish và PNG 16-bit cỡ Phone chạy đúng. Vẫn cần thử trên máy thật |
| | | | | |
