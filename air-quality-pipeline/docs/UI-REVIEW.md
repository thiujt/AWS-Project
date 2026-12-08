# Review giao diện dashboard

**IN REVIEW** · Milestone giao diện độc lập cho FCAJ Workshop. Nhánh `ui/dashboard-redesign` lấy từ `origin/main` tại `8e1198e`. Giao diện dùng Data Contract v1 đã có trên `main`, nên có thể review riêng với [PR #3 Ingest](https://github.com/thiujt/AWS-Project/pull/3). [Yêu cầu web trong Master Plan](../../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md#4-web-dashboard-công-khai) · [Data Contract v1](DATA-CONTRACT.md)

## Trước và sau

Bản trước đã có biểu đồ, song ngữ và năm thành phố. Trên mobile, khối AQI của một thành phố chiếm phần lớn màn hình đầu. Các mốc giờ được xếp theo danh sách timestamp xuất hiện, nên biểu đồ có thể nối qua khoảng thời gian thiếu ở tất cả chuỗi đang xem. Preview fixture hiển thị nguồn CAMS cùng thời gian cập nhật nhưng chưa có nhãn dữ liệu mẫu.

Bản mới đặt độ mới của dữ liệu, AQI cao/thấp và số thành phố có dữ liệu ở phần đầu. Khối chi tiết theo thành phố và bản đồ dùng lại dữ liệu fixture. Vị trí thành phố lấy từ tọa độ cấu hình ingest. Người dùng có thể chọn bằng thẻ, marker, bảng PM2.5 hoặc mục cao/thấp. Timeline dùng trục thời gian tuyến tính, tạo khoảng đứt ở giờ thiếu, tối đa 168 bản ghi mỗi thành phố. Thanh xem từng mốc giờ phân biệt giờ thiếu bản ghi và giờ có bản ghi chưa có AQI. Nhãn mức AQI, trạng thái tải, dữ liệu cũ, thiếu dữ liệu và lỗi đều có VI/EN.

| Góc nhìn | Trước | Sau |
|---|---|---|
| Desktop 1440 px | [Tổng quan trước](ui-review/before-desktop.png) | [Tổng quan sau](ui-review/after-desktop.png) · [Chi tiết Hà Nội](ui-review/after-desktop-city-detail.png) |
| Mobile 375 px | [Tổng quan trước](ui-review/before-mobile.png) | [Tổng quan sau](ui-review/after-mobile.png) · [Chi tiết Hà Nội](ui-review/after-mobile-city-detail.png) · [Bản đồ và thẻ](ui-review/after-mobile-map.png) |
| Trạng thái dữ liệu | — | [Dữ liệu cũ/thiếu](ui-review/state-stale-partial.png) · [Rỗng](ui-review/state-empty.png) · [JSON sai](ui-review/state-invalid.png) · [Lỗi mạng](ui-review/state-network.png) |

Ảnh tổng quan dùng fixture trong repo và giữ thời gian của fixture. Ảnh rỗng, lỗi và thiếu dữ liệu dùng các phản hồi kiểm thử tại máy. Số AQI trong ảnh là minh chứng giao diện.

## Kết quả kiểm thử

| Hạng mục | Kết quả |
|---|---|
| Node.js | `npm.cmd test` **43 PASS, 0 FAIL** trên nhánh UI. Thêm 5 bài test frontend cho ngưỡng EPA, đồng bộ tọa độ, fixture, null/stale/empty và giờ thiếu. [Test frontend](../tests/dashboard-ui.test.mjs) |
| Responsive | Chrome tại **375, 768, 1024 và 1440 px**. Đã kiểm tra chiều rộng trang, thẻ, bản đồ, bảng và biểu đồ. Không thấy tràn ngang ở các viewport đó. |
| Tương tác | Chọn thẻ bằng Tab/Enter, chọn marker bằng chạm, xem mốc giờ bằng phím mũi tên, đổi chế độ so sánh, VI/EN và trang phương pháp. Đã kiểm `prefers-reduced-motion`. Các cặp màu chữ/nền chính đã kiểm có tương phản từ 5,94:1 trở lên. |
| Trạng thái | Loading, fixture đủ dữ liệu, stale, thiếu thành phố/chỉ số, bản ghi AQI null, v1 rỗng, schema sai, lỗi mạng, phục hồi qua nút thử lại và giữ bản tải trước khi lần làm mới thất bại. |
| Tải tĩnh | HTML, CSS, JS, font, Chart.js, dữ liệu bản đồ và fixture đều tải qua local server cùng origin. Không thấy lỗi JavaScript/CSP. Chrome headless tải khoảng **0,68 MB** tài nguyên trong lần đo local. Không dùng kết quả này làm số đo CloudFront hoặc kết nối di động thật. |

## Xem tại máy và đưa lên hosting

Từ `air-quality-pipeline/`, chạy `node scripts/dev-server.mjs --port 5174` rồi mở [preview localhost](http://localhost:5174/). Khi dùng fixture, máy chủ preview trả nhãn `Dữ liệu mẫu`. Bản tĩnh triển khai tiếp tục đọc `data/dashboard.json` từ cùng origin. Assets mới nằm trong phạm vi upload hiện có, còn fixture nằm ngoài danh sách upload. Chart.js và font hiện có được tự host. Bản đồ dùng canvas với đường viền đất liền đã trích gọn, không gọi API bản đồ. [Dev server](../scripts/dev-server.mjs) · [Deploy script](../scripts/deploy-web.mjs) · [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/)

Chờ nhóm review giao diện và chốt PR. Kiểm thử CloudFront và trình duyệt trên điện thoại vật lý thuộc lượt triển khai được phê duyệt. Milestone này giữ schema, Lambda, S3, Scheduler, IAM, SAM và dự toán AWS như trên `main`.
