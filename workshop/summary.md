# Vietnam Air Quality Pipeline & Public Dashboard

**FCAJ · Try Catch Finally · Sydney (ap-southeast-2) · 23/12/2026**

[Dashboard](https://d24mmvmp0on6hb.cloudfront.net/) · [Báo cáo FCAJ tiếng Việt](https://d24mmvmp0on6hb.cloudfront.net/workshop/fcaj/vi/index.html) · [English FCAJ report](https://d24mmvmp0on6hb.cloudfront.net/workshop/fcaj/en/index.html) · [Video 05:12](https://d24mmvmp0on6hb.cloudfront.net/workshop/demo.mp4)

## Bài toán

Người xem cần biết chỉ số chất lượng không khí ở nơi mình sống và giờ nào nồng độ bụi mịn thay đổi. Nhóm xây dựng dashboard song ngữ cho 34 tỉnh, thành Việt Nam. Mỗi địa phương dùng một tọa độ đại diện. Dữ liệu từ mô hình CAMS qua Open-Meteo nên có thể khác với kết quả đo tại trạm gần nhà.

## Cách hệ thống hoạt động

EventBridge Scheduler gọi Lambda vào phút 05 mỗi giờ, theo giờ Việt Nam. Lambda kiểm tra dữ liệu và lưu từng phân vùng theo địa phương, ngày vào S3. Khi một nguồn lỗi, các điểm hợp lệ vẫn được xử lý. Khi tất cả đều lỗi, Lambda giữ bản tổng hợp gần nhất.

CloudFront đọc nội dung từ bucket web riêng qua OAC. Trình duyệt chỉ cần tải một tệp JSON để so sánh các điểm. Với dữ liệu dài hạn, Athena dùng bảng Glue có partition projection để truy vấn trực tiếp trên S3. CloudWatch giám sát lỗi, tuổi dữ liệu và AQI. SNS gửi email khi alarm đổi trạng thái.

## Kết quả kiểm chứng

| Hạng mục | Bằng chứng |
|---|---|
| Kiểm thử tại máy | 51/51 test đạt với Node.js 22.16.0 tại [bản tích hợp 3dfdf47](https://github.com/thiujt/AWS-Project/commit/3dfdf473d3728d2fa2eef5a76efce1af14a28129) |
| Vận hành | [218/218 khung giờ](https://github.com/thiujt/AWS-Project/blob/docs/workshop-report-draft/workshop/static/images/5-Workshop/runs-2026-12-23.json) từ 21:05 ngày 14/12 đến 22:05 ngày 23/12. Mỗi khung có một lượt đạt 34 điểm và ghi 68 tệp |
| Phân tích | 3.060 cặp điểm và ngày từ 90 ngày lịch sử. [Bảy truy vấn đã chạy](https://github.com/thiujt/AWS-Project/blob/docs/workshop-report-draft/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md). Q2 và Q3 mỗi câu quét 8.250.144 byte, dưới giới hạn 10 MiB |
| Bảo mật | [Truy cập S3 ẩn danh trả 403](https://github.com/thiujt/AWS-Project/blob/docs/workshop-report-draft/workshop/static/images/5-Workshop/athena-2026-12-23.json). [CloudFront](https://github.com/thiujt/AWS-Project/blob/docs/workshop-report-draft/workshop/static/images/5-Workshop/ui-proof-2026-12-23.json) trả đủ chín tệp giao diện khớp mã nguồn và 34 điểm còn mới |
| Dự toán | 7,19 USD cho 30 ngày với 34 điểm và một lần nạp lịch sử 90 ngày. [Cost Explorer](https://github.com/thiujt/AWS-Project/blob/docs/workshop-report-draft/workshop/static/images/5-Workshop/billing-2026-12-23.json) tạm ghi nhận 0,06514 USD trước credits cho toàn tài khoản trong bảy ngày 15–21/12 UTC. Hai phạm vi khác nhau |

## Sự cố và cách khắc phục

Khi nhóm tắt lịch QA, alarm ban đầu mất hơn bốn giờ mới báo. CloudWatch vẫn dùng những điểm dữ liệu tốt trước đó. Nhóm đổi sang chín kỳ 15 phút, điền 181 vào kỳ thiếu với ngưỡng 180. Trong [lần thử lại](https://github.com/thiujt/AWS-Project/blob/docs/workshop-report-draft/air-quality-pipeline/docs/PHASE-6-7-CHECKLIST.md), alarm báo sau 2 giờ 15 phút 17 giây và phục hồi sau khoảng 26 giây. Phép thử email riêng đã xác nhận cả ALARM và OK.

## Bàn giao

Nhóm đã xóa 26 tài nguyên của stack QA. Stack chính còn phục vụ demo. Dashboard, hai bản đọc Workshop và video trên CloudFront sẽ ngừng hoạt động sau khi dọn stack chính. [Bản trên GitHub](https://github.com/thiujt/AWS-Project/blob/docs/workshop-report-draft/workshop/QUICK-REVIEW.md) lưu mã nguồn, minh chứng và video. [XML kỹ thuật](https://github.com/thiujt/AWS-Project/blob/docs/workshop-report-draft/air-quality-pipeline/docs/architecture.xml) đang chờ nhóm trực tiếp hoàn thiện và xác nhận trước khi nộp.
