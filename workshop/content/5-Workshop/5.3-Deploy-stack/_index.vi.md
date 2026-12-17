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
sam validate --lint --profile fcaj-workshop --region ap-southeast-2
sam build --profile fcaj-workshop --region ap-southeast-2
```

Khi lưu đầu ra trên Windows, nhóm gặp lỗi mã hóa ở đường dẫn có dấu. Bật `PYTHONUTF8=1` trong phiên terminal rồi chạy lại. Cả lint lẫn build đều thành công sau bước này.

![Trích kết quả SAM lint và build tại máy](/images/5-Workshop/5.3-Deploy-stack/sam-build.png)

#### 3. Kiểm tra change set và triển khai

**Gate A** là phê duyệt chuẩn bị artifact và tạo change set. Sau khi được duyệt, chạy:

```bash
sam deploy --no-execute-changeset --profile fcaj-workshop --region ap-southeast-2
```

Đối chiếu stack, Region, tham số và các thao tác thêm, thay thế hoặc xóa. **Gate B** là phê duyệt thực thi đúng change set đã xem. Ở lần triển khai ngày 14/12/2026, change set thêm 26 tài nguyên, với 0 thao tác xóa và 0 thao tác thay thế. Chủ dự án duyệt riêng cả hai bước. [Quy trình và kết quả triển khai](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md)

Hình dưới dùng hồ sơ Gate A của lần triển khai, đối chiếu với số tài nguyên đọc được sau đó. CloudFormation trả `ChangeSetNotFound` khi tra lại change set đã thực thi.

![Hồ sơ change set và đối chiếu CloudFormation](/images/5-Workshop/5.3-Deploy-stack/changeset.png)

{{% notice note %}}
Lần đầu mất khoảng **5–15 phút**, phần lớn là chờ CloudFront distribution được tạo.
{{% /notice %}}

Sau Gate B, mở **CloudFormation → Change sets**, chọn đúng change set đã duyệt và chọn **Execute change set**. Khi stack hoàn tất, mở **Outputs** và ghi lại `WebsiteUrl`, `IngestFunctionName` và `OpsDashboardUrl`.

![Các đầu ra của stack từ AWS CLI](/images/5-Workshop/5.3-Deploy-stack/outputs.png)

#### 4. Kiểm tra trên Console

Mở **CloudFormation → Stacks → `aqi-pipeline`**: trạng thái phải là `CREATE_COMPLETE`, tab **Resources** liệt kê toàn bộ tài nguyên.

![Trạng thái và tài nguyên của stack từ AWS CLI](/images/5-Workshop/5.3-Deploy-stack/cloudformation.png)

#### 5. Xác nhận email SNS

Mở email **AWS Notification - Subscription Confirmation** gửi đến `AlertEmail` và chọn **Confirm subscription**. Khi đọc lại topic trên AWS, nhóm thấy một đăng ký email đã xác nhận và không còn đăng ký chờ.

![Số đăng ký email đã xác nhận từ AWS CLI](/images/5-Workshop/5.3-Deploy-stack/sns-confirm.png)
