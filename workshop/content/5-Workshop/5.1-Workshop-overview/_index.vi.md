---
title : "Tổng quan workshop"
date : 2026-12-04
weight : 1
chapter : false
pre : " <b> 5.1. </b> "
---

#### Bài toán

Người dân ở các thành phố lớn của Việt Nam thường muốn biết "không khí hôm nay có ổn không" trước khi ra đường, nhưng dữ liệu thường nằm rải rác ở nhiều ứng dụng và khó xem lại lịch sử. Workshop này xây dựng một hệ thống nhỏ, chi phí thấp, tự động:

+ Mỗi giờ lấy số liệu chất lượng không khí (US AQI, PM2.5, PM10, CO, NO₂, SO₂, O₃) tại 34 điểm đại diện cho 34 tỉnh, thành.
+ Lưu lại toàn bộ lịch sử để phân tích bằng SQL.
+ Hiển thị dashboard công khai: AQI hiện tại, xu hướng theo giờ, giờ ô nhiễm cao điểm trong 7 ngày và bảng so sánh các tỉnh, thành.
+ Gửi email khi AQI vượt ngưỡng hoặc khi pipeline ngừng hoạt động.

**Nguồn dữ liệu:** [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api), không cần API key. Đây là **dữ liệu mô hình khí quyển CAMS**, không phải số đo trực tiếp từ trạm quan trắc mặt đất, nên chỉ dùng để tham khảo, không thay thế tư vấn y tế.

#### Kiến trúc

![Sơ đồ kiến trúc](/images/5-Workshop/5.1-Workshop-overview/architecture.png)

{{% notice info %}}
Sơ đồ do nhóm tự vẽ bằng draw.io với AWS Architecture Icons. File gốc `.drawio` và bản xuất `.xml` nằm trong repo dự án.
{{% /notice %}}

Luồng dữ liệu:

1. **Amazon EventBridge Scheduler** gọi Lambda vào **phút 05 mỗi giờ** (múi giờ `Asia/Ho_Chi_Minh`).
2. **AWS Lambda** (Node.js 22, Arm64) gọi Open-Meteo cho 34 điểm theo từng nhóm 8 điểm song song, kiểm tra dữ liệu, rồi:
   + ghi dữ liệu thô dạng **JSON Lines** vào **S3 data bucket** theo khoá `raw/air_quality/city=<thành phố>/dt=<ngày>/data.jsonl`;
   + ghi một file tổng hợp `data/dashboard.json` vào **S3 web bucket**;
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

Khối lượng công việc rất nhỏ (một lần chạy ngắn mỗi giờ) nên một máy chủ chạy 24/7 sẽ lãng phí và phải tự vá lỗi, sao lưu. Với Lambda và S3, hệ thống chỉ tính tiền khi chạy, tự mở rộng và không có máy chủ để quản lý. Website là trang tĩnh nên S3 + CloudFront đủ dùng, không cần web server.
