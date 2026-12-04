---
title : "Triển khai hạ tầng bằng AWS SAM"
date : 2026-12-04
weight : 3
chapter : false
pre : " <b> 5.3. </b> "
---

Toàn bộ hạ tầng nằm trong một file `template.yaml` (AWS SAM). Một lần `sam deploy` tạo đủ: 2 S3 bucket, Lambda và IAM role, lịch EventBridge Scheduler, Glue database và bảng, Athena workgroup, CloudFront distribution, SNS topic, 8 CloudWatch alarm và 1 CloudWatch dashboard.

#### 1. Tạo file cấu hình triển khai

```bash
cd air-quality-pipeline
cp samconfig.toml.example samconfig.toml
```

Mở `samconfig.toml`, thay `you@example.com` bằng email nhận cảnh báo. File này đã được `.gitignore` nên không bị commit.

| Tham số | Giá trị mặc định | Ý nghĩa |
|---|---|---|
| `AlertEmail` | (bắt buộc) | Email nhận cảnh báo từ SNS |
| `AqiThreshold` | `150` | Ngưỡng US AQI để bật alarm "AQI cao" cho từng thành phố |
| `ScheduleState` | `ENABLED` | Bật/tắt lịch chạy mỗi giờ |
| `GlueDatabaseName` | `aqi_db` | Tên database trong Glue Data Catalog |
| `ProjectionStartDate` | `2025-01-01` | Ngày sớm nhất Athena tìm phân vùng |

#### 2. Kiểm tra và build

```bash
sam validate --lint
sam build
```

![sam validate và sam build](/images/5-Workshop/5.3-Deploy-stack/sam-build.png)

#### 3. Triển khai

```bash
sam deploy
```

SAM hiển thị danh sách tài nguyên sẽ tạo (change set). Kiểm tra rồi nhập `y` để xác nhận.

![Change set](/images/5-Workshop/5.3-Deploy-stack/changeset.png)

{{% notice note %}}
Lần đầu mất khoảng **5–15 phút**, phần lớn là chờ CloudFront distribution được tạo.
{{% /notice %}}

Khi xong, SAM in ra các **Outputs** của stack. Ghi lại `WebsiteUrl`, `IngestFunctionName` và `OpsDashboardUrl`.

![Outputs của stack](/images/5-Workshop/5.3-Deploy-stack/outputs.png)

#### 4. Kiểm tra trên Console

Mở **CloudFormation → Stacks → `aqi-pipeline`**: trạng thái phải là `CREATE_COMPLETE`, tab **Resources** liệt kê toàn bộ tài nguyên.

![Stack trên CloudFormation](/images/5-Workshop/5.3-Deploy-stack/cloudformation.png)

#### 5. Xác nhận email SNS

AWS gửi email **"AWS Notification - Subscription Confirmation"** tới địa chỉ `AlertEmail`. Mở email và bấm **Confirm subscription**. Nếu bỏ qua bước này, alarm vẫn chạy nhưng bạn sẽ không nhận được email.

![Xác nhận đăng ký SNS](/images/5-Workshop/5.3-Deploy-stack/sns-confirm.png)
