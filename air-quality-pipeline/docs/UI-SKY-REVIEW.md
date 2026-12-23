# Rà soát giao diện Sky

## Hiệu năng mở dashboard ngày 23/12/2026

So sánh nhánh `ui/fast-dashboard` với `3dfdf47`. Chrome dùng cùng bộ dữ liệu mẫu 34 điểm ở `web/dev-fixtures/dashboard.json`, cùng CSP và máy chủ cục bộ nén gzip trừ WOFF2. Mỗi bản đo ba lần với Lighthouse 12.8.2, cấu hình mobile mặc định và cache trống. Bảng lấy trung vị từng chỉ số. Thời gian thực tế qua CloudFront còn phụ thuộc đường truyền và thiết bị.

| Chỉ số | Trước | Sau |
|---|---:|---:|
| Hiệu năng | 69/100 | 98/100 |
| Khả năng truy cập | 100/100 | 100/100 |
| Hiển thị nội dung đầu tiên (FCP) | 2,37 giây | 1,47 giây |
| Hiển thị nội dung lớn nhất (LCP) | 3,98 giây | 1,99 giây |
| Tổng thời gian chặn (TBT) | 660 ms | 120 ms |
| Dung lượng tải ban đầu | 431.720 byte | 163.258 byte |
| Tệp font | 15 | 3 |

Ba lượt sau tối ưu đạt 98, 77 và 98. Lượt thứ hai có TBT gần 1 giây, trong đó Lighthouse ghi nhận một tác vụ khoảng 851 ms không xác định được nguồn. [Kết quả từng lượt](ui-review/fast/lighthouse.json)

### Kiểm tra trên Chrome

- Mở trang ở 320, 375, 768 và 1440 px. Kiểm tra không tràn ngang, dữ liệu chỉ tải một lần và biểu đồ chưa tải khi ở đầu trang. So sánh [trước](ui-review/fast/before375.png) và [sau](ui-review/fast/final375.png). [320 px](ui-review/fast/final320.png) · [1440 px](ui-review/fast/final1440.png)
- Chọn Hà Nội bằng bản đồ, gõ `da nang` và nhấn Enter. Chuyển ngôn ngữ, thử 24 và 72 giờ, bật so sánh. Khi chuyển giữa các phần, [menu đánh dấu đúng vị trí](ui-review/fast/final-chart.png). Quay về đầu trang giữ địa phương đã chọn.
- Thử đường dẫn `?location=hanoi#history` khi chặn Chart.js. Trang vẫn hiện số liệu theo giờ. Khi mạng chậm, đổi ngôn ngữ trong lúc tải biểu đồ, xác nhận hai canvas hoạt động sau khi tải.
- Giả lập HTTP 503 và danh sách trống, nhấn thử lại để khôi phục. Kiểm tra dữ liệu thiếu một điểm và cảnh báo cũ. Trang Phương pháp không tải JSON hoặc Chart.js.

## Bản Sky trước tối ưu

Nhánh `ui/sky-ux-polish` dựa trên `main` tại `99f5fea`, đã gộp giao diện Sky và danh mục 34 tỉnh, thành. Bản local dùng fixture CAMS có sẵn, được gắn nhãn **Dữ liệu mẫu**.

## Thay đổi để review

| Điểm cần cải thiện | Kết quả |
|---|---|
| Cảnh báo dữ liệu cũ chiếm một hàng ngang bên dưới dashboard | Giữ nhãn **Dữ liệu cũ** cạnh giờ cập nhật. Mục **Xem thêm** mở lời giải thích tại cùng khu vực và có thể thu gọn. |
| Thanh điều hướng tối và thiếu lối tắt trên mobile | Thanh nền sáng có mục hiện hành, điều hướng đầy đủ trên điện thoại và logo luồng khí dùng chung với favicon ở cả hai trang. |
| Phải cuộn xuống bảng mới đổi được địa phương | Có bộ chọn 34 tỉnh, thành và nút đi đến biểu đồ ngay dưới chỉ số hiện tại. URL `?location=hue` mở trực tiếp Huế. Tìm kiếm có một kết quả có thể nhấn Enter để mở chi tiết. |
| Tiêu đề lặp lại mức AQI và thời gian | Tên địa phương đứng riêng, mức AQI và thời điểm của mô hình nằm cùng số liệu. |
| Nút sắp xếp bị tràn ở 320 px, bảng cấp hạng cho dòng thiếu dữ liệu | Nhãn nút xuống dòng khi cần, cột sắp xếp có `aria-sort`. Địa phương có số liệu cũ hoặc thiếu vẫn xem được và hiển thị dấu gạch ở cột hạng. |
| Biểu đồ dài khó đọc trên điện thoại | Có khoảng 24 giờ, 3 ngày và tất cả dữ liệu hiện có. Hai địa phương dùng cùng khoảng thời gian. Chú giải trên mobile nhường chiều rộng cho đường biểu đồ. Mốc thiếu giờ và AQI null vẫn được giữ trong bộ đọc theo giờ. |

## Ảnh tại máy

| Khung nhìn | Trước | Sau |
|---|---|---|
| Desktop 1440 px | [Sky từ main](ui-review/sky/before-desktop.png) | [Dashboard](ui-review/sky/after-desktop.png) |
| Mobile 375 px | [Sky từ main](ui-review/sky/before-mobile.png) | [Dashboard](ui-review/sky/after-mobile.png) · [So sánh theo giờ](ui-review/sky/after-trend-mobile.png) |
| Trang Phương pháp | | [Điều hướng mobile](ui-review/sky/after-about-mobile.png) |
| Trạng thái dữ liệu | | [Mở Xem thêm](ui-review/sky/freshness-expanded.png) · [Thiếu dữ liệu](ui-review/sky/state-partial.png) · [Dữ liệu rỗng](ui-review/sky/state-empty.png) · [Lỗi định dạng](ui-review/sky/state-invalid.png) |

## Kiểm thử

- `npm.cmd test` đạt **51/51**. Hai kiểm thử frontend bổ sung kiểm tra cửa sổ thời gian chung, mốc thiếu/null và xếp hạng theo số liệu hợp lệ.
- Chrome kiểm tra ở **320, 375, 768, 881, 1024 và 1440 px**, bằng VI/EN. Đã thử mở và thu gọn cảnh báo bằng phím Enter và chạm, điều hướng giữa hai trang, chọn địa phương, chọn khoảng giờ, hai đường AQI và phục hồi sau lỗi mạng hoặc JSON sai. Trang chạy với CSP của dev server, tài nguyên nội bộ và hỗ trợ giảm chuyển động.
- Rà soát PR bổ sung ba trường hợp. Link từ Phương pháp cuộn tới đúng mục khi dữ liệu tải chậm. Biểu đồ chuyển bố cục khi đổi chiều màn hình qua mốc 640 px. Bộ chọn địa phương vẫn hoạt động khi trình duyệt chưa hỗ trợ `Array.prototype.toSorted`.
- Các tệp web tĩnh tiếp tục đọc `data/dashboard.json` theo Data Contract v1. Các phép kiểm tra chạy ở local.

Chạy `node scripts/dev-server.mjs --port 5176` trong thư mục `air-quality-pipeline`. Có thể mở [dashboard](http://localhost:5176/) hoặc [bản chọn sẵn Huế](http://localhost:5176/?location=hue).
