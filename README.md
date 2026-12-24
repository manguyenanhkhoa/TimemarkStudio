# Timemark Studio — Vercel / PWA

Phiên bản static web app của Timemark, xử lý video **ngay trên thiết bị** bằng Canvas + MediaRecorder.
Video đầu vào không được upload lên Vercel hay bất kỳ API xử lý video nào. Video đầu ra chỉ nằm tạm trong bộ nhớ trình duyệt cho đến khi người dùng tải/chia sẻ.

## Chạy thử trên máy

Có thể mở `index.html` để xem giao diện, nhưng để PWA/service worker hoạt động đầy đủ nên chạy qua localhost:

```bash
npx serve .
```

Mở URL localhost mà lệnh hiển thị.

## Deploy lên Vercel

1. Giải nén ZIP này.
2. Đưa toàn bộ nội dung thư mục vào một GitHub repository mới (hoặc thư mục deploy riêng).
3. Vào https://vercel.com/new và Import Git Repository.
4. Framework Preset: **Other**.
5. Build Command: để trống.
6. Output Directory: `.`.
7. Deploy.

Có thể deploy bằng Vercel CLI từ thư mục này:

```bash
npm i -g vercel
vercel
```

Chọn project mới, framework Other, output `.`. Khi muốn cập nhật production:

```bash
vercel --prod
```

## Cài lên iPhone

1. Mở URL Vercel bằng Safari.
2. Chạm nút Share.
3. Chọn **Add to Home Screen**.
4. Mở Timemark từ biểu tượng ngoài màn hình chính.

## Các chức năng

- Hai khu vực sidebar: Chỉnh clip / Timemark.
- Trim: chọn thời điểm bắt đầu và kết thúc.
- Crop: zoom, dịch ngang/dọc; kết hợp tỷ lệ 3:4 hoặc 9:16, chế độ crop/contain.
- Mute: xuất video không âm thanh.
- Timemark: giữ bố cục và các thông số hiện tại; font giờ khóa Barlow Condensed, weight 600, size 71.
- Ngày giờ không nhận giá trị sau thời điểm hiện tại.
- 720p / 1080p; chiều ngang giờ và vị trí cụm ngày giữ các giá trị điều chỉnh cũ.

## Giới hạn quan trọng

- Xuất video bằng MediaRecorder theo thời gian thực: clip 60 giây có thể cần khoảng 60 giây để ghi.
- Trong lúc xuất, không khóa màn hình, không chuyển tab/đóng Safari. iOS có thể tạm dừng tác vụ nền.
- Khả năng xuất MP4 phụ thuộc trình duyệt và thiết bị. App ưu tiên MP4 nếu được hỗ trợ; nếu không, sẽ dùng WebM.
- Video độ phân giải cao/thời lượng dài có thể tốn RAM và pin, đặc biệt trên iPhone đời cũ.
- App không lưu video trên server; nếu tải lại trang hoặc đóng tab trước khi tải xuống, bản xuất tạm thời sẽ mất.
- Để đảm bảo font và icon PWA được tải lần đầu, thiết bị cần có Internet. Google Fonts dùng để tải Barlow Condensed / Roboto Condensed / Roboto.

## Bảo mật và riêng tư

JavaScript chỉ đọc file người dùng chọn bằng File API và tạo video đầu ra bằng Canvas/MediaRecorder. Không có route upload, API xử lý server, database hoặc cloud storage.
