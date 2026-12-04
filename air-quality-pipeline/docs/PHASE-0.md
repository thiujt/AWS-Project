# Báo cáo nghiệm thu Phase 0 — Chuẩn bị AWS

Kiểm tra ngày 04/12/2026 cho project **Try Catch Finally** tại `ap-southeast-2` (Sydney). AWS CLI và SAM CLI sử dụng profile `fcaj-workshop` với credentials tạm thời từ `aws login`.

**Phase 0 đạt các hạng mục nghiệm thu.** Phiên AWS, quyền IAM qua mô phỏng, đăng ký MFA, Budget và email nhận cảnh báo đã được ghi nhận. Workload estimate Sydney đã lưu và đối chiếu với template SAM. Ứng dụng chờ chủ dự án phê duyệt triển khai.

| Hạng mục | Trạng thái | Kết quả |
|---|---|---|
| Mã nguồn và công cụ tại máy | **PASS** | Đã clone repo. AWS CLI 2.43.1, SAM CLI 1.174.1 và Node.js 22.16.0 khả dụng. |
| Cấu hình dự án tại máy | **PASS** | Plan, README, cấu hình mẫu SAM và các script sử dụng Sydney và profile `fcaj-workshop` theo mặc định. |
| Kiểm thử tại máy | **PASS** | 31/31 bài test Node.js. `sam validate --lint` và `sam build` thành công với profile `fcaj-workshop` và Region Sydney. |
| STS và AWS account | **PASS** | STS xác nhận phiên assumed role `AccountFullAccessRole`. `account get-account-information` xác nhận tài khoản thuộc project **Try Catch Finally**, trạng thái `ACTIVE`. |
| Quyền IAM | **PASS qua mô phỏng** | Role `managed/AccountFullAccessRole` có policy `AdministratorAccess`. 74/74 hành động đại diện được phép. Kiểm tra bổ sung `iam:PassRole` cho Lambda và Scheduler, cùng `cloudformation:CreateChangeSet` cho SAM, đều được phép trong mô phỏng. |
| Đăng ký MFA cho AWS Builder ID | **PASS** | Chủ dự án xác nhận thiết bị **TOTP** được liệt kê trên Console, đăng ký ngày **04/12/2026**, và đã thêm recovery email. |
| MFA của phiên CLI cũ | **Không xác nhận** | CloudTrail ghi `mfaAuthenticated=false` cho phiên assumed role và `MFAUsed=No` tại sự kiện `ConsoleLogin` khớp ARN phiên. Bằng chứng đăng ký TOTP chỉ xác nhận cấu hình MFA trên Builder ID. |
| Paid Plan và credits | **PASS** | Free Tier API xác nhận `PAID`, `ACTIVE`, đã đối chiếu credits và chi phí hiện có. Chi tiết Billing được lưu tại máy. |
| Spend Limit | **Theo Console chủ dự án** | **$20/tháng**, trạng thái **Within limit** theo lần kiểm tra Console của chủ dự án. Không có thao tác chỉnh Spend Limit. |
| Budget trên AWS | **PASS** | Đã tạo `fcaj-workshop-monthly` với chu kỳ tháng và giới hạn **$10 USD**. AWS trả về đúng hai cảnh báo chi phí thực tế `ACTUAL` ở ngưỡng **$5** và **$10**, với địa chỉ email khớp cấu hình. Cả hai ngưỡng ở trạng thái `OK`. Không có Budget Actions. |
| Xác thực email Budget | **PASS** | Chủ dự án xác nhận **Verified** trên Console. AWS User Notifications trả về `active` cho đúng địa chỉ liên kết với hai ngưỡng $5 và $10. |
| Đối chiếu dự toán với SAM | **PASS** | **$6,21/tháng** theo đơn giá công khai tại Sydney và nhóm giá CloudFront châu Á, trước credits, hạn mức miễn phí và thuế. Kiểm tra thêm kịch bản tăng request S3 do Athena cho kết quả **$6,74/tháng**. Xem [dự toán và đầu vào Calculator](COST.md). |
| AWS Pricing Calculator | **PASS** | Workload estimate `FCAJ-AQI-Pipeline-Sydney-Phase-0` ở trạng thái `VALID`, đủ 17 dòng. AWS tính **$6,2053401/tháng**, làm tròn thành **$6,21**. Bản lưu trong tài khoản có [bản xuất JSON](phase-0-calculator.json) và [hướng dẫn xuất từ Console](COST.md#kết-quả-aws-pricing-calculator-đã-lưu). |

Các thay đổi do trợ lý thực hiện trên AWS giới hạn ở cấu hình và xác minh Budget, cùng một Workload estimate miễn phí. Budget **$10/tháng** đã được đọc lại sau khi lưu dự toán. Lệnh CloudFormation chỉ đọc không thấy stack ứng dụng `aqi-pipeline` hay stack phụ của SAM. Spend Limit **$20/tháng** và Advanced Features được giữ nguyên. Chưa tạo Bill estimate.

## Danh tính, IAM và MFA

```powershell
aws configure list-profiles
aws sts get-caller-identity --profile fcaj-workshop --region ap-southeast-2
aws account get-account-information --profile fcaj-workshop --region ap-southeast-2
```

STS đã xác minh `Account` trùng với tài khoản project trả về từ Account Management API. Bằng chứng đăng ký TOTP do chủ dự án đối chiếu tại **AWS Builder ID → Security → Multi-factor authentication (MFA) devices**. AWS giải thích rằng các trường MFA trong sự kiện `ConsoleLogin` có thể mang giá trị `No`/`false` đối với phiên federated. [CloudTrail ConsoleLogin](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-event-reference-aws-console-sign-in-events.html) · [MFA cho AWS Builder ID](https://docs.aws.amazon.com/signin/latest/userguide/mfa-builder-id.html)

IAM Policy Simulator dùng ARN của role IAM với path `/managed/`. Các hành động mẫu dưới đây đều vượt qua mô phỏng, gồm kiểm tra SCP mà simulator trả về. Kết quả chỉ áp dụng cho các hành động, tài nguyên và điều kiện đã kiểm tra. Quyền lúc CloudFormation thực thi và quyền CloudFront OAC đọc đối tượng S3 cần kiểm thử sau khi có phê duyệt triển khai. [IAM Policy Simulator](https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies_testing-policies.html) · [SCP/RCP cho AWS Projects](https://docs.aws.amazon.com/accounts/latest/reference/scps-and-rcps-for-projects.html) · [Quyền AWS SAM](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-permissions-cloudformation.html)

| Giai đoạn | Các quyền chính cần đối chiếu |
|---|---|
| Budget và quyền đọc | `budgets:ViewBudget` cho các API `Describe*`, `budgets:ModifyBudget` cho `CreateBudget` và thay đổi cảnh báo. Kiểm tra quyền Billing tương ứng theo loại account. [Quyền AWS Budgets theo API](https://docs.aws.amazon.com/service-authorization/latest/reference/list_budgets.html) |
| Đóng gói và triển khai SAM | CloudFormation tạo, xem và thực thi change set cùng quyền dùng AWS SAM transform. S3 đọc/ghi SAM artifacts. IAM tạo hai role, gắn inline policy và `iam:PassRole` cho Lambda và Scheduler. |
| Tài nguyên stack | Các thao tác tạo/cập nhật/xóa cho S3 và bucket policy, Lambda, EventBridge Scheduler, Glue Data Catalog, Athena workgroup, CloudWatch Logs/alarms/dashboard, SNS email, CloudFront distribution/OAC/response headers. |
| Nạp dữ liệu, vận hành và cleanup | `lambda:InvokeFunction`, S3 uploads/list/delete theo bucket, CloudFront invalidation, Athena queries và đọc Glue/S3, xem CloudWatch/SNS, CloudFormation xóa stack. |

## Cấu hình Budget

- Tên `fcaj-workshop-monthly`. Theo dõi toàn bộ account của project để bao gồm chi phí CloudFront toàn cầu và SAM artifacts.
- Loại `COST`, chu kỳ `MONTHLY`, giới hạn `10 USD`. Hai cảnh báo `ACTUAL`, ngưỡng tuyệt đối `5 USD` và `10 USD`, cùng địa chỉ email do chủ dự án cung cấp.
- Theo dõi chi phí trước credits, hoàn tiền và thuế để cảnh báo mức sử dụng ngay cả khi còn credits. Budget chỉ gửi email và không tự động thực thi hành động lên tài nguyên. Spend Limit riêng của project theo dõi chi phí theo cơ chế AWS Settings. [Giá AWS Budgets](https://aws.amazon.com/aws-cost-management/aws-budgets/pricing/) · [AWS Budget trên tài khoản project](https://docs.aws.amazon.com/cost-management/latest/userguide/bcm-lite-use-budget.html) · [Spend Limit](https://docs.aws.amazon.com/accounts/latest/reference/create-spend-limit.html)

Đã xác minh cấu hình và subscriber qua AWS Budgets API. `NotificationState=OK` phản ánh ngưỡng chi phí hiện tại. Trạng thái `active` từ User Notifications xác nhận địa chỉ có thể nhận email. [Xác thực địa chỉ nhận email Budget](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-email-recipients.html)

```powershell
$accountId = aws sts get-caller-identity --profile fcaj-workshop --region ap-southeast-2 --query Account --output text
if ($LASTEXITCODE -ne 0) { throw 'AWS STS check failed' }
aws budgets describe-budget --profile fcaj-workshop --region ap-southeast-2 --account-id $accountId --budget-name fcaj-workshop-monthly
aws budgets describe-notifications-for-budget --profile fcaj-workshop --region ap-southeast-2 --account-id $accountId --budget-name fcaj-workshop-monthly
```

## Quyết định triển khai

Hồ sơ Phase 0 đã sẵn sàng để chủ dự án duyệt. Chờ phê duyệt riêng trước khi chạy SAM deploy hoặc tạo tài nguyên ứng dụng. Chi phí thực tế và hành vi của stack sẽ được đo sau triển khai.
