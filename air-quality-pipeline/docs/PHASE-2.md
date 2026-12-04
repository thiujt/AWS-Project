# Phase 2 — Ingest và kiểm tra trước triển khai

**PHASE 2 — READY FOR DEPLOYMENT REVIEW.** Mã ingestion, test tại máy và SAM offline đã đạt. Việc tạo change set, triển khai và nghiệm thu AWS thật chờ phê duyệt riêng cho commit Phase 2. [Checklist P2](PHASE-2-CHECKLIST.md)

## 1. Phase 1 và nền GitHub

Chủ dự án `thiujt` đã merge [PR #2](https://github.com/thiujt/AWS-Project/pull/2) và ghi Phase 1 `APPROVED` ở [`8e1198e`](https://github.com/thiujt/AWS-Project/commit/8e1198e69a41f273f4be468a4a0cb37ab24566d0). Commit đó chấp nhận bản sơ đồ kỹ thuật của PR và ghi bản nộp FCAJ do nhóm hoàn thiện ở giai đoạn báo cáo. Nhánh `phase-2/ingest` dựa trên `origin/main` tại `8e1198e`. Ba tệp trên cùng commit giữ nội dung đã xác minh từ `9402784`. [Draw.io](architecture.drawio) · [XML](architecture.xml) · [PNG](architecture.png) · [Phase 1](PHASE-1.md#f-acceptance)

Đã đối chiếu luồng Scheduler → Lambda → Open-Meteo/S3, CloudWatch/SNS, Glue/Athena, CloudFront/OAC và IAM với SAM và hợp đồng dữ liệu. [Master Plan v2.2](../../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md#10-roadmap--cổng-nghiệm-thu) · [Architecture](ARCHITECTURE.md) · [Data Contract](DATA-CONTRACT.md)

## 2. Audit ingestion

| Hạng mục | Kết quả |
|---|---|
| Hourly | Hiện có đủ năm thành phố, truy vấn Open-Meteo theo `Asia/Ho_Chi_Minh`, retry một lần cho timeout, lỗi mạng, 429 và 5xx. Chuẩn hóa UTC+7, loại giờ tương lai và dòng toàn null, từ chối timestamp sai/trùng. |
| Đầu ra | Ghi đè cùng khóa JSON Lines `city/dt`, kiểm tra số giờ trước khi ghi. `data/dashboard.json` giữ schema v1. Một thành phố lỗi giữ dữ liệu trước đó nếu đọc được, bốn thành phố còn lại tiếp tục. |
| P1 · Backfill và đếm lượt ghi | Sau PUT lỗi, dừng hàng đợi của thành phố đó và chờ các PUT đã chạy kết thúc. Thống kê `filesWritten` đếm PUT thành công kể cả khi một phần của thành phố thất bại. Backfill vẫn kiểm đủ 24 giờ cho tất cả ngày trước khi ghi. |
| P1 · Dashboard và heartbeat | Dashboard v1 đã lưu có cấu trúc `cities` không hợp lệ được bỏ qua để kết quả mới vẫn xuất được. Nếu PUT dashboard lỗi, handler ghi `dashboard_write_failed`, trả lỗi và dùng tuổi của dashboard đã xuất trước đó cho `DataAgeMinutes`. `CitiesFailed` vẫn đếm lỗi theo thành phố. |
| Giới hạn | Các PUT S3 theo partition độc lập. Những PUT hợp lệ đã thành công được giữ khi một PUT khác lỗi. Lượt thử lại dùng cùng khóa. Thử nghiệm local dùng storage giả lập, chưa kiểm tra retry/timeout thực của S3 và IAM runtime. |

Thay đổi mã ở [app.mjs](../src/ingest/app.mjs) và [summary.mjs](../src/ingest/summary.mjs). Giữ nguyên city IDs, partition, schema JSON Lines, dashboard v1 và SAM template.

## 3. Kiểm thử

```powershell
npm.cmd test
sam validate --lint --profile fcaj-workshop --region ap-southeast-2
sam build --profile fcaj-workshop --region ap-southeast-2
git diff --check
```

**43 PASS, 0 FAIL**, tăng 5 so với mốc 38. Test mới kiểm tra DNS retry và nội dung trả về, lỗi PUT raw theo thành phố, phục hồi khi dashboard cũ hỏng, giữ dashboard cũ cùng heartbeat khi PUT lỗi, và backfill chờ PUT đang chạy rồi thử lại trên cùng khóa. Suite hiện có bao phủ HTTP 200/429/5xx, timeout, timestamp sai/trùng/tương lai, null và dữ liệu thiếu, cả năm thành phố lỗi, ghi lại cùng giờ, backfill thiếu giờ và Data Contract v1. [App tests](../tests/app.test.mjs) · [Client tests](../tests/client.test.mjs) · [Contract tests](../tests/contract.test.mjs)

SAM lint và build **PASS offline**, dùng profile cấu hình tại máy chỉ có Region. Kiểm tra link Markdown, `git diff --check` và mẫu dữ liệu nhạy cảm đạt. Đợt này dùng mock/fixture. Bằng chứng Open-Meteo thật cho cả năm thành phố kế thừa Phase 1 và lượt kiểm tra 90 ngày của chủ dự án ở `8e1198e`. [Phase 1 tests](PHASE-1.md#d-testing)

## 4. Tài nguyên trong change set dự kiến

| Phạm vi | Tài nguyên và thông số |
|---|---|
| P2 · Lambda và logs | `IngestFunction` chạy `nodejs22.x`, Arm64, 256 MB, timeout 120 giây, role riêng và log group giữ 14 ngày. Lambda async retry 0. |
| P2 · Scheduler | `ScheduleV2` mỗi giờ phút 05 theo `Asia/Ho_Chi_Minh`, target đúng Lambda, cửa sổ linh hoạt tắt, tối đa một lần retry giao event với tuổi tối đa 3.600 giây. SAM sinh schedule, role invoke và cấu hình async của Lambda khi transform. |
| P2 · S3 và IAM | `DataBucket` dùng SSE-S3, ownership của bucket owner, chặn public access và policy buộc TLS. Role Lambda chỉ ghi raw, đọc/ghi khóa dashboard và ghi log. Role Scheduler chỉ invoke Lambda đích. |
| P4 · Phân tích | Một Glue database, một bảng có partition projection và một Athena workgroup với cutoff 10 MiB. Kết quả ở `athena-results/` hết hạn sau 7 ngày. |
| P5 · Vận hành | Tám CloudWatch alarms, một dashboard và một SNS topic với đăng ký email. EMF được ghi ra log bởi Lambda. |
| P6 · Web | Một web bucket private, bucket policy, một CloudFront distribution, OAC và response headers policy. |

SAM dùng CloudFormation transform. Khi nhận lượt được duyệt, kiểm tra `CAPABILITY_IAM`, quyền `iam:PassRole` cho Lambda/Scheduler, quyền đóng gói lên S3 và toàn bộ tài nguyên trong change set. `resolve_s3` có thể chuẩn bị staging cho SAM. [SAM template](../template.yaml) · [SAM config mẫu](../samconfig.toml.example) · [Bằng chứng mô phỏng quyền Phase 0](PHASE-0.md#danh-tính-iam-và-mfa)

## 5. Chi phí, rollback và điều kiện triển khai

Dự toán giữ **$6,21/tháng** trước credits và thuế cho một stack Sydney. CloudWatch khoảng **$5,97**, CloudFront khoảng **$0,14** trong giả định đã lưu. Chạy đồng thời hai stack hoặc tăng log, request và lưu lượng có thể làm chi phí cao hơn. Giữ Budget **$10**, cảnh báo **>$5** và **>$10**, Spend Limit **$20**. Kết quả STS và mô phỏng quyền từ Phase 0 là bằng chứng lịch sử. [COST.md](COST.md) · [Phase 0](PHASE-0.md)

**AWS runtime — UNVERIFIED.** Trong đợt này chưa dùng phiên AWS để xác minh danh tính, quyền thực tế hay stack đang có. Chưa nhận lượt, tạo artifact, change set hoặc triển khai. Trước lần deploy đầu, người giữ lượt cần kiểm tra STS đúng project, quyền hiệu lực, stack trùng, email cảnh báo, tham số và change set toàn stack. Cần chủ dự án phê duyệt riêng cho bước chuẩn bị change set và triển khai. [Cổng triển khai](PHASE-2-CHECKLIST.md#1-điều-kiện-trước-triển-khai)

Sau deploy, kiểm hai lượt Scheduler thật và dữ liệu cả năm thành phố, kể cả nội dung JSON Lines, `CitiesFailed` và tuổi dashboard. Nếu có lỗi, dùng CloudFormation Events, xác minh rollback về trạng thái ổn định và dừng ingest nếu cần. Chỉ cleanup sau khi được duyệt và bảo toàn dữ liệu cần giữ. [Nghiệm thu và rollback](PHASE-2-CHECKLIST.md#4-rollback-và-cleanup-khi-có-phê-duyệt)
