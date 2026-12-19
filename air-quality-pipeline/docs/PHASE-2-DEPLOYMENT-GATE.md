# Phase 2 — Rà soát cổng triển khai

**Deployment pending.** Rà soát ngày 04/12/2026. Commit ứng viên `4534ab14fb389cd089486e0d8c81fb4e9a4ea123` trên `phase-2/ingest`, PR #3 từ `main` tại `8e1198e`. Phần cập nhật sau kiểm thử chỉ gồm tài liệu. [Commit ứng viên](https://github.com/thiujt/AWS-Project/commit/4534ab14fb389cd089486e0d8c81fb4e9a4ea123) · [PR #3](https://github.com/thiujt/AWS-Project/pull/3) · [Checklist P2](PHASE-2-CHECKLIST.md)

Các phép đo và số liệu bên dưới ghi nhận ứng viên ban đầu gồm năm điểm. Để trình Gate A cho `main` hiện hành, lấy phạm vi 34 điểm và dự toán tương ứng trong [Checklist Phase 2](PHASE-2-CHECKLIST.md). Quy trình duyệt Gate A và Gate B ở mục 5 áp dụng cho commit và change set được chọn.

## 1. Bằng chứng local và GitHub

| Hạng mục | Kết quả |
|---|---|
| Phase 1 | **APPROVED.** Chủ dự án `thiujt` merge PR #2 và ghi phê duyệt trên `main`. [Commit phê duyệt](https://github.com/thiujt/AWS-Project/commit/8e1198e69a41f273f4be468a4a0cb37ab24566d0) · [PR #2](https://github.com/thiujt/AWS-Project/pull/2) |
| PR #3 | **Draft, mở, có thể merge theo GitHub.** Tại thời điểm review, chưa có review hoặc bình luận mới của nhóm. Ứng viên có một commit mã so với `main`. |
| Kiểm thử | **LOCAL TESTED.** Chạy lại `npm.cmd test` trên `4534ab1`, **43/43 PASS**. `sam validate --lint` và `sam build` offline đều **PASS** cho `fcaj-workshop` ở `ap-southeast-2`. [Thay đổi ingest và test](PHASE-2.md#3-kiểm-thử) |

## 2. AWS preflight chỉ đọc

Thực hiện với profile `fcaj-workshop` tại `ap-southeast-2`. Lượt này không tạo staging, change set hoặc tài nguyên ứng dụng. Bằng chứng công khai chỉ chứa trạng thái đã lọc. Không lưu Account ID, ARN của phiên đăng nhập, email hoặc số dư credits trong repo.

| Kiểm tra | Kết quả |
|---|---|
| STS, tên project, Region | **AWS VERIFIED.** Phiên tạm thời của `fcaj-workshop` còn hiệu lực tại lúc kiểm tra. STS và Account API xác nhận project **Try Catch Finally** ở trạng thái `ACTIVE`. Region mặc định của profile và các truy vấn regional là Sydney. |
| CloudFormation và tài nguyên trùng | **AWS VERIFIED trong phạm vi tên kiểm tra.** `ListStacks` trả 0 stack đang tồn tại cho `aqi-pipeline` và 0 stack `aws-sam-cli-managed-default`. Không có deployment `aqi-pipeline` đang chạy tại thời điểm truy vấn. Kiểm kê tên dự kiến cho Lambda, Scheduler, S3, log group, Glue, Athena, CloudWatch, SNS, CloudFront/OAC và response headers policy không thấy tài nguyên trùng. |
| IAM/PassRole | **SIMULATED.** Đọc được role đang dùng. Các hành động mẫu tạo và quản lý role, `iam:PassRole` cho Lambda và Scheduler, và các hành động CloudFormation trên ARN stack, S3 staging/app, Lambda, Scheduler và KMS đã cho kết quả `allowed` trong mô phỏng với context tương ứng. |
| CloudFormation trên SAM transform | **UNVERIFIED.** `cloudformation:CreateChangeSet` trên ARN stack trả `allowed`. ARN SAM transform do AWS sở hữu trả `implicitDeny` cả trong mô phỏng role hiện tại lẫn đối chứng với policy mô phỏng `Allow` trên `Resource=*`. Quyền hiệu lực của transform còn cần xác minh khi tạo change set đã được phê duyệt. [Giới hạn IAM Policy Simulator](https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies_testing-policies.html) |
| Budget và credits | **AWS VERIFIED.** Budget **$10/tháng**, cảnh báo ACTUAL **>$5** và **>$10**. Free Tier API trả Paid Plan đang hoạt động và credits còn dương. |
| Spend Limit | **UNVERIFIED qua CLI trong lượt này.** Bằng chứng Console Phase 0 ghi **$20/tháng**. Giữ nguyên và đối chiếu Console trước deploy. [Phase 0](PHASE-0.md) |
| Hành vi CloudFormation, role runtime và Scheduler trên AWS | **UNVERIFIED.** Chờ change set được phê duyệt và nghiệm thu AWS sau triển khai. |

## 3. Kiểm kê CloudFormation và SAM

`template.yaml` có **23** logical resources. SAM transform offline tạo **26** logical resources trong application stack, gồm **8** cho P2 và **18** cho các phase sau. Để chạy transform tại máy, dùng giá trị CodeUri S3 giả lập trong bản sao bộ nhớ. Hai giá trị `ScheduleState` cho cùng tập tài nguyên. [SAM template](../template.yaml) · [Cấu hình SAM mẫu](../samconfig.toml.example) · [Master Plan §10](../../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md#10-roadmap--cổng-nghiệm-thu)

| Resource | AWS Service | Purpose | Phase | Cost Risk | Security |
|---|---|---|---|---|---|
| `IngestFunction` (1) | Lambda | Ingest hourly và backfill. Node.js 22, Arm64, 256 MB, 120 giây | P2 | Lượt gọi và thời lượng, tăng khi retry hoặc invoke thủ công | Role riêng, cấu hình lấy từ biến môi trường |
| `IngestFunctionEventInvokeConfig` (1) | Lambda | Cấu hình async với retry ứng dụng bằng 0 | P2 | Giới hạn gọi lại khi xử lý lỗi | Do SAM sinh, dùng `$LATEST` |
| `IngestFunctionHourly` (1) | EventBridge Scheduler | Phút 05 giờ Việt Nam. Retry giao event tối đa 1, tuổi event 3.600 giây | P2 | 720 lượt theo lịch/30 ngày khi bật | Target đúng ARN Lambda, flexible window tắt |
| `IngestRole`, `IngestFunctionHourlyRole` (2) | IAM | Hai role và hai inline policies | P2 | Tính theo dịch vụ được gọi | Lambda chỉ ghi raw/log và đọc ghi dashboard. Scheduler chỉ invoke Lambda đích |
| `DataBucket`, `DataBucketPolicy` (2) | S3 | JSON Lines theo `city/dt`, kết quả Athena hết hạn sau 7 ngày | P2 và P4 | Storage, PUT, LIST và GET | Private, Block Public Access, ownership bucket owner, SSE-S3, bắt buộc TLS |
| `IngestLogGroup` (1) | CloudWatch Logs | Log Lambda và EMF, giữ 14 ngày | P2 | Ingest, lưu trữ, query log và metric từ EMF | Role Lambda giới hạn quyền ghi log group của stack |
| `GlueDatabase`, `AirQualityTable` (2) | Glue Data Catalog | Database `aqi_db` và bảng partition projection | P4 | Catalog và truy vấn | Quyền quản trị/đọc tách khỏi role ingest |
| `AthenaWorkGroup` (1) | Athena | SQL on-demand, output location bắt buộc, cutoff 10 MiB | P4 | Bytes scanned, S3 LIST/GET và kết quả | Output vào data bucket private |
| `AqiHighHcmAlarm`, `AqiHighHanoiAlarm`, `AqiHighDanangAlarm`, `AqiHighCanthoAlarm`, `AqiHighHaiphongAlarm`, `LambdaErrorsAlarm`, `CitiesFailedAlarm`, `HeartbeatAlarm` (8) | CloudWatch Alarms | AQI, Lambda Errors, lỗi theo thành phố và heartbeat | P5 | Tám alarms được tạo khi chạy change set | ALARM và OK gửi SNS. Heartbeat coi dữ liệu thiếu là vi phạm, kể cả khi schedule tạm tắt |
| `OpsDashboard` (1) | CloudWatch Dashboard | Bảng theo dõi vận hành | P5 | Khoảng $3/tháng theo đơn giá lưu | Dashboard toàn cầu, hiển thị metrics Sydney |
| `AlertTopic` (1), một đăng ký email trong `Subscription` | SNS | Nhận ALARM/OK và yêu cầu xác nhận email | P5 | Requests và email tùy hoạt động | Chốt email chung, lưu cục bộ. Thông báo vận hành cần xác nhận đăng ký |
| `WebBucket`, `WebBucketPolicy` (2) | S3 | Nội dung web và `data/dashboard.json` | P6 | S3 requests và storage | Private, Block Public Access, SSE-S3 và TLS. Policy chỉ cho CloudFront đọc qua OAC gắn đúng distribution |
| `WebDistribution`, `WebOriginAccessControl`, `SecurityHeadersPolicy` (3) | CloudFront | Một distribution `PriceClass_200`, OAC ký SigV4 và response headers | P6 | HTTPS requests và data transfer | Chuyển HTTP sang HTTPS, origin giới hạn ở web bucket |

EMF tạo tối đa **7 chuỗi custom metric** trong mô hình tải hiện tại. Các metric, inline IAM policies, email subscription khai báo trong topic và object ZIP không phải logical resources riêng trong bảng 26. Khi dùng `resolve_s3`, stack staging `aws-sam-cli-managed-default` là stack riêng. Template bootstrap của SAM CLI đang dùng khai báo **2** logical resources gồm `SamCliSourceBucket` và `SamCliSourceBucketBucketPolicy`. Bucket staging có Block Public Access, SSE-KMS và versioning. Nếu phải tạo staging, storage, requests, phiên bản artifact và thao tác KMS có thể phát sinh chi phí ngay ở Gate A.

## 4. Chi phí và lựa chọn lịch chạy

Mốc [Calculator đã lưu](phase-0-calculator.json) và [COST.md](COST.md) vẫn là **$6,21/tháng** trước credits, hạn mức miễn phí và thuế. CloudWatch khoảng **$5,97**, gồm dashboard $3 và 8 alarm metrics. CloudFront khoảng **$0,14** với 1 GB và 20.000 HTTPS requests. Mô hình còn gồm 750 lượt gọi Lambda, 9.000 S3 PUT/LIST, 20.000 GET và 200 truy vấn Athena. Chi phí S3 có thể tăng khi backfill hoặc quét nhiều partition. Chạy thêm một stack, retry kéo dài, log tăng và staging sau deploy lỗi đều cần theo dõi riêng. Budget là cơ chế cảnh báo và credits bù chi phí theo điều kiện áp dụng.

`ScheduleState` mặc định `ENABLED` và hỗ trợ `DISABLED` qua tham số. Đề xuất `DISABLED` cho change set đầu để kiểm tra Lambda và S3 thủ công trước. Lựa chọn này giữ nguyên kiến trúc, thay trạng thái khởi tạo so với mặc định, và cần được xác nhận trước Gate A. CloudWatch, SNS và CloudFront vẫn được tạo khi execute. SNS có thể gửi email xác nhận ngay khi tạo topic. Heartbeat có thể ALARM khi hai datapoint đánh giá bị thiếu, kể cả lúc stack mới tạo hoặc đang tắt lịch. Bật Scheduler sau đó bằng change set được duyệt riêng. [SAM config mẫu](../samconfig.toml.example)

## 5. Hai cổng phê duyệt

1. **Gate A — Tạo change set.** Chốt SHA ứng viên đã kiểm thử, review PR #3, xác nhận lượt, AWS project, Region, email SNS, `AqiThreshold=150`, `ScheduleState` và Spend Limit trên Console. Xác nhận phạm vi có thể tạo staging và cần kiểm tra quyền hiệu lực của SAM transform khi tạo change set. Sau phê duyệt rõ ràng của chủ dự án, người giữ lượt mới được đóng gói, tải artifact và tạo change set bằng mục 3 của [checklist](PHASE-2-CHECKLIST.md#3-triển-khai-và-nghiệm-thu-sau-khi-được-duyệt). Báo lại ID change set trong kênh riêng, trạng thái, mọi Add/Modify/Remove/Replacement, tham số, IAM capabilities và chênh lệch chi phí. Dừng tại đó. Nếu AWS từ chối transform, ghi lý do và trạng thái staging rồi dừng để chủ dự án xem xét.
2. **Gate B — Thực thi đúng change set.** Chủ dự án duyệt chính ID, SHA, Region và tham số đã xem. Sau đó mới thực thi, giữ rollback mặc định và lưu stack events. Nếu SHA, đầu vào hoặc change set thay đổi, trình lại bản thay đổi để duyệt. Rà soát change set chưa được thực thi hoặc staging còn sót theo quy trình cleanup đã duyệt.

## 6. Nghiệm thu AWS sau deploy

1. Ghi `CREATE_COMPLETE` hoặc `UPDATE_COMPLETE` hợp lệ. Đối chiếu phiên bản và cấu hình Lambda, Scheduler, data bucket, IAM, logs, CloudWatch/SNS và Outputs đã duyệt.
2. **Kiểm thử thủ công.** Gọi Lambda theo checklist với cửa sổ giờ đang mở. Đối chiếu đúng năm thành phố ở raw và dashboard, UTC+7, JSON Lines v1, không trùng hoặc vượt giờ hiện tại, `CitiesFailed=0`. Có thể invoke lại cùng giờ cho T02. Ghi rõ request thủ công trong bằng chứng.
3. **Kiểm thử lịch.** Với schedule `ENABLED`, theo dõi hai lượt phút 05 theo `Asia/Ho_Chi_Minh`. Ghép `scheduledTime` và request ID trong log với `ingested_at` trong S3 trên cả hai lượt. Cả năm thành phố có dữ liệu hợp lệ, không trùng giờ hoặc ghi giờ tương lai. Đối chiếu dashboard v1, `CitiesFailed=0`, CloudWatch logs và EMF. Kiểm tra email SNS và theo dõi Billing. Chỉ nghiệm thu P2 sau khi xác nhận Scheduler thật và không còn lỗi P0/P1. [Data Contract](DATA-CONTRACT.md) · [Checklist P2](PHASE-2-CHECKLIST.md)

## 7. Rollback và bảo toàn dữ liệu

| Sự cố | Phát hiện | Dừng, rollback và bảo toàn dữ liệu |
|---|---|---|
| Change set sai hoặc vượt phạm vi | Có Remove, Replacement, sai target/Region hoặc chi phí tăng | Dừng ở Gate A. Sửa cấu hình từ commit đã review và trình lại. Hủy change set/staging đã bỏ khi được phép. |
| CloudFormation thất bại | Stack Events, trạng thái `CREATE_FAILED`, `UPDATE_ROLLBACK_*` hoặc `DELETE_FAILED` | Chờ rollback mặc định, ghi lỗi gốc và kiểm kê tài nguyên sót. Với update đã hoàn tất nhưng cần quay lại, dùng commit và tham số ổn định trước đó qua change set mới. |
| Open-Meteo lỗi | `city_failed`, Lambda Errors, `CitiesFailed` | Kiểm tra HTTP, timeout và số retry. Giữ partition hợp lệ. Nếu lỗi kéo dài, dừng Scheduler qua thay đổi được duyệt và phục hồi nguồn trước khi thử lại cùng khóa. |
| Scheduler gọi trùng | Request ID và `scheduledTime` trùng với nhiều invocation hoặc có schedule cùng target | Kiểm tra một lịch và một stack, phân biệt retry với lịch thứ hai. Tạm dừng lịch sai khi được duyệt, kiểm tra partition chưa bị trùng giờ rồi mới bật lại. |
| S3 ghi lỗi | AccessDenied, `city_failed`, `backfill_city_failed` hoặc số PUT thấp | Chờ PUT đang chạy kết thúc, ngừng thêm tải, kiểm tra quyền và keys. Giữ object đã ghi hợp lệ và thử lại trên cùng keys khi sửa lỗi. |
| Dashboard JSON lỗi | `dashboard_write_failed`, fixture/schema sai hoặc `DataAgeMinutes` tăng | Giữ bản S3 đã xuất, kiểm tra `Content-Type`, lỗi PUT và schema. Dùng bản đã xác minh khi cần phục hồi. |
| CloudWatch/SNS báo sai | Đọc alarm history, datapoints và subscription, so với trạng thái schedule | Đối chiếu missing data và thời gian chờ của Heartbeat. Nếu cần đổi cấu hình, trình change set riêng. Giữ lịch sử log và cảnh báo. |
| Chi phí tăng bất thường | Billing, Budget alert hoặc số request/log vượt giả định | Dừng ingest và job thủ công khi được duyệt. Kiểm kê cả tài nguyên web, CloudWatch và staging. Giữ dữ liệu cần dùng trước khi cleanup, kiểm tra Billing sau 24–48 giờ. |

CloudFormation rollback cấu hình và có thể giữ tài nguyên đã lỗi xóa. Object S3 cần kiểm kê riêng. Trước cleanup đã được phê duyệt, dừng Scheduler, chờ invocation đang chạy và sao lưu dữ liệu cần giữ. Kiểm tra độc lập tài nguyên của stack và staging dùng chung sau khi xóa. Giữ Budget và Spend Limit. [Cleanup theo Master Plan](../../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md#12-clean-up) · [Script cleanup](../scripts/cleanup.mjs)

## 8. Quyết định

**PARTIAL — Đủ bằng chứng để trình Gate A, chờ phê duyệt.** STS, kiểm kê tên trùng, Budget, mã ứng viên và SAM offline đều đã đối chiếu. Còn cần chủ dự án chốt PR/SHA, người giữ lượt và tham số. Spend Limit hiện thời chờ đối chiếu Console. Chỉ Gate A mới cho phép thực hiện phép thử quyền SAM transform bằng change set. Gate B và nghiệm thu runtime tiếp tục ở trạng thái chờ.
