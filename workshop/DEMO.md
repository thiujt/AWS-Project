# Demo | AWS Air Quality Pipeline

[Video MP4](demo.mp4) · Thuyết minh tiếng Anh bằng Microsoft Zira, chú thích tiếng Việt. Video trình bày ảnh chụp, thử nghiệm QA và kết quả AWS lưu theo từng mốc. Ảnh biểu đồ di động từ bộ kiểm thử UI. Số liệu vận hành tra trong [bản tóm tắt](summary.md).

## 00:00  Không khí Việt Nam

Chọn một trong 34 điểm để xem US AQI. Nguồn CAMS mô phỏng chất lượng không khí, vì vậy mỗi điểm chỉ đại diện cho một vị trí.

What does the air look like in your city today? This dashboard compares thirty four locations in Vietnam. Each value represents one point in an atmospheric model.

## 00:14  Đọc xu hướng trên điện thoại

Chọn khung 24 hoặc 72 giờ rồi chạm vào đồ thị để xem từng mốc. Đây là ảnh kiểm thử giao diện di động.

Select a location and switch between the last twenty four and seventy two hours. Tap a point on the chart to see how conditions changed during the day.

## 00:28  Từ một điểm đến cả nước

Bản đồ và bảng so sánh cùng dùng một tệp dữ liệu. Người xem có thể đổi địa phương mà không phải chạy truy vấn Athena.

On a larger screen, the map and comparison table share one data file. Changing locations in the browser does not start a new database query.

## 00:42  Kiến trúc tại Sydney

Luồng 1 và 2 thu thập dữ liệu. Luồng 3 phục vụ web, luồng 4 truy vấn lịch sử và luồng 5 gửi cảnh báo. Đây là bản kỹ thuật.

Follow the five numbered paths. A scheduled function collects the data. Separate paths serve the public website, query the historical archive, and notify the team when something goes wrong.

## 00:57  Lịch thu thập mỗi giờ

EventBridge Scheduler kích hoạt Lambda vào phút 05 theo giờ Việt Nam. Thời điểm chạy và thời điểm dữ liệu nguồn có thể khác nhau.

The scheduler starts a Lambda function five minutes past each hour, Vietnam time. We keep the time of collection separate from the time represented by the source data.

## 01:11  Đọc nhật ký Lambda

Một lượt hoàn tất xử lý đủ 34 điểm và ghi 68 tệp. Nếu một điểm lỗi, Lambda vẫn xử lý những điểm còn lại.

This completion record shows thirty four successful locations and sixty eight files written. When an individual location fails, the function continues processing the others.

## 01:25  Tổ chức dữ liệu trên S3

Mỗi khóa chứa mã địa phương và ngày. Chạy lại cùng giờ ghi vào đúng phân vùng và tránh đếm trùng khi phân tích.

Each storage key identifies a location and a date. When a run repeats, the pipeline updates that partition so the same hour is not counted twice.

## 01:39  Nạp lịch sử 90 ngày

Kiểm kê S3 xác nhận 3.060 cặp điểm và ngày. Đợt nạp lịch sử tách biệt với các lượt cập nhật theo giờ.

To analyze longer trends, we loaded ninety days of history for every location. The inventory contains three thousand and sixty location and date pairs.

## 01:53  Cập nhật website

Lambda ghi data/dashboard.json vào bucket web riêng. Khi toàn bộ nguồn lỗi, website giữ bản hợp lệ gần nhất và hiển thị tuổi dữ liệu.

The function publishes a compact snapshot to a separate web bucket. If every source request fails, the site keeps the last valid snapshot and shows its age.

## 02:07  Giới hạn mỗi truy vấn

Athena dùng bảng Glue với partition projection. Workgroup buộc mã hóa kết quả và đặt giới hạn quét 10 MiB cho mỗi lần chạy.

Athena reads the archive through a Glue table with partition projection. The workgroup enforces encrypted output and limits each query to ten mebibytes of scanned data.

## 02:21  Giờ nào có nhiều bụi mịn?

Q2 gom dữ liệu theo điểm và giờ địa phương. Q3 xếp hạng theo PM2.5 trung bình. Mỗi truy vấn quét 8.250.144 byte.

Query two groups fine particles by location and local hour. Query three ranks locations by average concentration. Each query scanned just under eight mebibytes, within our limit.

## 02:36  Phân tích theo ngày

Q5 chia 34 địa phương thành năm nhóm để kiểm soát số byte quét. Ảnh là phần kết quả của nhóm hai điểm cuối.

For longer time ranges, we split the locations into five groups. This sample shows the final two locations and the count of days above the daily reference level.

## 02:50  Theo dõi vận hành

Dashboard CloudWatch tập hợp lượt gọi, lỗi, thời gian chạy và tuổi dữ liệu. Nhóm kiểm tra các chỉ số này khi dữ liệu ngừng cập nhật.

When the website stops updating, we check the operations dashboard. Invocation counts, errors, duration, and data age help us identify where the delay started.

## 03:04  Thử ngắt lịch trong môi trường QA

Nhóm tắt lịch riêng của QA. Sau 200 phút, giao diện báo dữ liệu cũ. Nhấn Xem thêm để đọc giải thích. Lịch chính vẫn chạy.

We paused the schedule on a separate test stack. After two hundred minutes the mobile page flagged stale data. The production schedule continued to run.

## 03:18  Sửa cảnh báo đến muộn

Lần thử đầu mất hơn bốn giờ. Khi thử lại trên QA với 9 kỳ 15 phút, Heartbeat chuyển ALARM sau 2 giờ 15 phút 17 giây.

Our first alarm took over four hours to trigger. We changed how missing samples are handled. On a separate retest, the alarm fired after two hours and fifteen minutes.

## 03:32  Kiểm tra đường gửi email

Ở ca T12 riêng, người nhận xác nhận cả hai email thử nghiệm ALARM và OK từ SNS. Phép đo thời gian T11 đã tắt gửi email.

We tested email delivery separately. The recipient confirmed both the alarm and recovery messages from the notification service. The timing retest did not send email.

## 03:46  Khôi phục luồng dữ liệu

Khi bật lại lịch QA, lượt 15:05 ghi đủ 34 điểm và cảnh báo cũ trên web biến mất. Ảnh ghi lại kết quả khôi phục.

Once we restarted the test schedule, the next run collected all thirty four locations. The mobile page showed fresh data again and cleared the stale warning.

## 04:00  Kiểm tra quyền truy cập

CloudFront trả HTTP 200. Yêu cầu ẩn danh vào hai bucket S3 đều trả 403. Trang web sử dụng Origin Access Control.

The public page loads through CloudFront. Direct anonymous requests to the two storage buckets return access denied. Only the intended path serves the public dashboard.

## 04:14  Kiểm tra lịch chạy liên tục

Từ 21:05 ngày 14/12 đến 22:05 ngày 23/12, CloudWatch có đủ 218 lượt theo giờ. Tuần đầu đạt 168 trên 168.

We checked each scheduled time against completion records. All two hundred and eighteen hourly slots contained a healthy run, including every hour of the first seven days.

## 04:28  Dự toán trước khi triển khai

Calculator ban đầu tính 6,21 USD cho 5 điểm. Khi mở rộng lên 34 điểm và nạp lịch sử một lần, dự toán 30 ngày là 7,19 USD.

The original calculator estimate covered five locations. Scaling to thirty four locations, including one historical load, brought the projected cost to seven dollars and nineteen cents over thirty days.

## 04:43  Đối chiếu chi phí đã ghi nhận

Từ 15 đến 21/12 theo UTC, toàn tài khoản ghi nhận khoảng 0,065 USD trước credits. Số liệu AWS còn tạm tính và khác phạm vi dự toán.

For seven full days, the account recorded about six and a half cents of usage before credits. These provisional figures cover the whole account and a shorter period.

## 04:57  Dọn tài nguyên thử nghiệm

CloudFormation đã xóa 26 tài nguyên QA. Stack chính vẫn phục vụ demo. Sau khi nhóm duyệt dọn stack chính, cần kiểm tra Billing sau 24–48 giờ.

CloudFormation removed twenty six test resources. The main dashboard remains available for review. After the team approves production cleanup, check billing again within one to two days.
