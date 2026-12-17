---
title : "Tổng quan workshop"
date : 2026-12-04
weight : 1
chapter : false
pre : " <b> 5.1. </b> "
---

#### Bài toán

Ngoài chỉ số AQI hiện tại, nhóm muốn trả lời hai câu hỏi từ dữ liệu đã lưu. Giờ nào trong ngày PM2.5 thường cao nhất? Trong 90 ngày đã nạp, mỗi điểm có bao nhiêu ngày vượt mức tham chiếu PM2.5 trung bình 24 giờ? Dashboard hiển thị xu hướng gần đây, còn Athena dùng lịch sử theo ngày để trả lời các câu hỏi dài hơn.

**Nguồn dữ liệu:** [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api), không cần API key. Đây là **dữ liệu mô hình khí quyển CAMS**, không phải số đo trực tiếp từ trạm quan trắc mặt đất, nên chỉ dùng để tham khảo, không thay thế tư vấn y tế.

#### Kiến trúc

<!-- ![Sơ đồ kiến trúc](/images/5-Workshop/5.1-Workshop-overview/architecture.png) -->

Sơ đồ tham chiếu dùng phạm vi 34 điểm và luồng đang triển khai ở Sydney. Nhóm có thể chỉnh file nguồn trước khi chốt sơ đồ nộp. [File draw.io](/images/5-Workshop/5.1-Workshop-overview/architecture-reference.drawio) · [Bản XML](/images/5-Workshop/5.1-Workshop-overview/architecture-reference.xml)

![Sơ đồ tham chiếu cho hệ thống chất lượng không khí 34 điểm tại Sydney](/images/5-Workshop/5.1-Workshop-overview/architecture-reference.png)

Luồng dữ liệu:

1. **Amazon EventBridge Scheduler** gọi Lambda vào **phút 05 mỗi giờ** (múi giờ `Asia/Ho_Chi_Minh`).
2. **AWS Lambda** (Node.js 22, Arm64) gọi Open-Meteo cho 34 điểm theo từng nhóm 8 điểm song song, kiểm tra dữ liệu, rồi:
   + ghi dữ liệu thô dạng **JSON Lines** vào **S3 data bucket** theo khoá `raw/air_quality/city=<thành phố>/dt=<ngày>/data.jsonl`;
   + ghi `data/dashboard.json` vào **S3 web bucket** sau một lượt có dữ liệu hợp lệ. Nếu cả 34 điểm đều lỗi, bản đã xuất bản được giữ lại;
   + ghi log và metric (EMF) vào **CloudWatch**.
3. **Amazon CloudFront** phục vụ website (HTML, CSS, JS và `dashboard.json`) từ web bucket private qua **OAC**, chỉ qua HTTPS.
4. **Amazon Athena** truy vấn data bucket bằng SQL, dùng bảng `air_quality_hourly` trong **AWS Glue Data Catalog** với partition projection (không cần crawler).
5. **CloudWatch Alarms** theo dõi AQI, lỗi Lambda, thành phố lỗi và độ "tươi" của dữ liệu; khi chuyển trạng thái thì gửi email qua **Amazon SNS**.

#### Các dịch vụ AWS sử dụng

| Dịch vụ | Vai trò |
|---|---|
| Amazon EventBridge Scheduler | Lập lịch chạy mỗi giờ |
| AWS Lambda | Thu thập, kiểm tra, chuyển đổi dữ liệu và ghi metric |
| Amazon S3 | Data lake (dữ liệu thô, kết quả Athena) và nơi chứa website |
| AWS Glue Data Catalog | Định nghĩa bảng cho Athena (partition projection) |
| Amazon Athena | Phân tích dữ liệu bằng SQL |
| Amazon CloudFront | Phân phối dashboard công khai qua HTTPS |
| Amazon CloudWatch | Logs, metrics, dashboard vận hành, alarms |
| Amazon SNS | Gửi email cảnh báo |
| AWS IAM | Role riêng cho Lambda và Scheduler, quyền tối thiểu |
| AWS CloudFormation / SAM | Triển khai toàn bộ hạ tầng từ `template.yaml` |

#### Vì sao không dùng EC2?

Ingest chỉ chạy một lượt mỗi giờ. Vì vậy nhóm dùng Lambda cho phần xử lý, S3 để lưu lịch sử và CloudFront để phục vụ các tệp web. Khi thêm điểm theo dõi, nhóm cập nhật danh mục địa điểm và dùng lại cùng lịch chạy.
