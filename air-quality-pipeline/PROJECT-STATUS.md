# Tiến độ dự án và bàn giao nhóm

## A. Project Overview

**Vietnam Air Quality Data Pipeline & Public Dashboard** thu thập dữ liệu CAMS theo giờ cho năm thành phố Việt Nam, lưu dữ liệu thô trên S3, phân tích qua Athena và phục vụ dashboard công khai qua CloudFront. Dự án phục vụ Workshop FCAJ.

| Mục | Thông tin |
|---|---|
| Repository | [thiujt/AWS-Project](https://github.com/thiujt/AWS-Project) |
| Kế hoạch | [Master Plan v2.2](../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md) |
| Môi trường | AWS project **Try Catch Finally**, Sydney `ap-southeast-2`, profile `fcaj-workshop`. Kiểm thử mã nguồn tại máy dùng Node.js 22. |
| Cập nhật | 04/12/2026, giờ Việt Nam |
| Nhánh làm việc | `phase-1/design-validation` · [Đầu nhánh mới nhất trên GitHub](https://github.com/thiujt/AWS-Project/commits/phase-1/design-validation) |
| Mốc đã đồng bộ trước bàn giao | [`1bd4b92f2882afe1ac3847ffe4a120753937a8bb`](https://github.com/thiujt/AWS-Project/commit/1bd4b92f2882afe1ac3847ffe4a120753937a8bb) |

## B. Current Progress

| Phase theo Master Plan | Trạng thái | Milestone |
|---|---|---|
| Phase 0 — Chuẩn bị | **PASS** | Đã nghiệm thu môi trường, quyền theo phạm vi mô phỏng, bảo vệ chi phí và dự toán. [Báo cáo Phase 0](docs/PHASE-0.md) |
| Phase 1 — Thiết kế | **PARTIAL** | Đã kiểm chứng API, khóa hợp đồng dữ liệu v1 và đối chiếu Calculator. Sơ đồ chính thức và phê duyệt milestone còn thiếu. [Báo cáo Phase 1](docs/PHASE-1.md) |
| Phase 2–8 — Ingest đến Workshop | **Chưa bắt đầu** | Repo đã có mã nguồn và SAM cho nhiều thành phần trước cổng P2. Phase 2 chờ duyệt Phase 1, các phase sau theo thứ tự trong Master Plan. |

Phase 1 dùng kiểm thử tại máy và API Open-Meteo công khai. Kết quả AWS từ Phase 0 là xác minh tài khoản và chi phí. Application stack `aqi-pipeline` **chưa triển khai**.

## C. Phase 0 — Infrastructure Preparation

- AWS CLI `2.43.1`, SAM CLI `1.174.1` và profile `fcaj-workshop` được xác nhận trong Region `ap-southeast-2`. STS xác minh đúng project. Các quyền được dùng cho kế hoạch đã được đối chiếu qua IAM Policy Simulator.
- Đăng ký MFA TOTP cho AWS Builder ID đã được xác nhận. Trạng thái MFA của phiên CLI cũ vẫn chưa được xác nhận.
- Budget **$10/tháng** có hai cảnh báo chi phí thực tế **>$5** và **>$10**. Địa chỉ nhận đã xác minh. **Spend Limit $20/tháng** theo Console của chủ dự án.
- Workload estimate Sydney trên AWS Pricing Calculator đã xác minh ở khoảng **$6,21/tháng**. Kết quả thuộc kịch bản tải dự kiến, chưa có bằng chứng Billing của application stack. [Chi tiết dự toán](docs/COST.md) · [Bằng chứng Calculator](docs/phase-0-calculator.json)

## D. Phase 1 — Design Validation

**PARTIAL.** Đã kiểm chứng Open-Meteo cho cả năm thành phố, xác nhận schema JSON Lines và dashboard v1, và chạy thử backfill 90 ngày trong bộ nhớ. `npm test` đạt **34/34**. SAM lint offline đạt. Tài liệu kiến trúc tham chiếu và dự toán Sydney đã được đối chiếu. [Hợp đồng dữ liệu](docs/DATA-CONTRACT.md) · [Kiến trúc](docs/ARCHITECTURE.md) · [Kiểm thử](docs/PHASE-1.md#d-testing)

Còn thiếu bản `.drawio` chính thức do nhóm tự vẽ bằng AWS Architecture Icons, tệp `.xml` xuất từ draw.io, kết quả xác minh sơ đồ và phê duyệt Phase 1.

## E. Technical Status

| Component | Implemented | Tested | Deployed | Notes |
|---|---|---|---|---|
| Open-Meteo client | Có | Mock HTTP/timeout và curl thật cho 5 thành phố | Chưa | Curl gọi trực tiếp API nhà cung cấp. Lambda trên AWS chưa gọi API. [Client](src/ingest/client.mjs) |
| Lambda ingestion | Có | Hourly và backfill trong bộ nhớ, contract, lỗi một phần | Chưa | Chưa xác minh invocation và retries trong AWS. [Handler](src/ingest/app.mjs) |
| S3 data model | Có | JSON Lines, khóa phân vùng và dashboard kiểm thử với storage giả lập | Chưa | Cần xác minh object và bucket policies khi triển khai. [Contract](docs/DATA-CONTRACT.md) |
| EventBridge Scheduler | Có trong SAM | SAM lint offline | Chưa | Chưa quan sát lịch kích hoạt Lambda thực tế. [SAM template](template.yaml) |
| Athena / Glue | Có | SAM lint offline. Chạy SQL trên AWS chưa xác minh. | Chưa | Có bảng projection, workgroup và 7 truy vấn SQL. [Truy vấn](athena/queries/) |
| CloudWatch / SNS | Có | Test EMF và SAM lint offline | Chưa | Chưa có log CloudWatch của ứng dụng hoặc email cảnh báo SNS. [Metrics](src/ingest/metrics.mjs) |
| Web dashboard | Có | Fixture dashboard v1 qua test contract. README đã ghi nhận thử trình duyệt tại máy. | Chưa | URL công khai và dữ liệu làm mới qua CDN chưa xác minh. [Web](web/) |
| CloudFront | Có trong SAM | SAM lint offline | Chưa | OAC, cache, HTTPS và response headers chờ kiểm thử AWS. [SAM template](template.yaml) |
| SAM infrastructure | Có | Lint offline PASS ở Phase 1, build PASS theo Phase 0 | Chưa | Stack ứng dụng chờ phê duyệt riêng. [Hạ tầng](template.yaml) |

## F. What's Next — Việc cần làm tiếp theo

`P0` đến `P3` trong bảng này là mức ưu tiên bàn giao. Tên phase và các cổng nghiệm thu vẫn theo Master Plan. Chi tiết theo dõi ở [TASK-BOARD](docs/TASK-BOARD.md).

| Ưu tiên | Việc | Người phụ trách | Trạng thái | Nghiệm thu và bằng chứng | File liên quan | Phụ thuộc |
|---|---|---|---|---|---|---|
| P0 | Đồng bộ GitHub và bàn giao nhóm | Unassigned | IN REVIEW | Commit và tài liệu mở được trên nhánh Phase 1, kèm PR để nhóm review. | [README](../README.md), [TASK-BOARD](docs/TASK-BOARD.md) | Nhóm review PR. |
| P1 | Vẽ, xuất và đối chiếu sơ đồ chính thức | Unassigned | TODO | `.drawio`, `.xml` và ghi nhận review khớp kiến trúc SAM. | [Kiến trúc](docs/ARCHITECTURE.md), [Master Plan](../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md) | Nhóm nhận việc vẽ. |
| P1 | Nghiệm thu Phase 1 | Unassigned | BLOCKED | Chủ dự án duyệt milestone sau khi bằng chứng sơ đồ đầy đủ. | [PHASE-1](docs/PHASE-1.md) | Sơ đồ chính thức và kết quả review. |
| P2 | Chuẩn bị Phase 2 — Ingest | Unassigned | BLOCKED | Sau khi được duyệt, kiểm tra Lambda, data bucket, Scheduler và test ingest theo Master Plan. | [Handler](src/ingest/app.mjs), [SAM](template.yaml), [tests](tests/) | Phase 1 đã nghiệm thu và chủ dự án cho phép chuyển phase. |
| P3 | Triển khai AWS | Unassigned | BLOCKED | Có phê duyệt riêng trước lần deploy. Sau đó thu bằng chứng stack và ingest theo giờ. | [Hướng dẫn AWS](README.md), [PHASE-0](docs/PHASE-0.md) | Phê duyệt triển khai và điều kiện nghiệm thu theo Master Plan. |

## G. Team Handoff

1. Clone repository và kiểm tra nhánh bàn giao.

   ```bash
   git clone https://github.com/thiujt/AWS-Project.git
   cd AWS-Project
   git fetch origin
   git switch --track origin/phase-1/design-validation
   git log -1 --format=%H origin/phase-1/design-validation
   ```

2. Đọc [README](../README.md), [Master Plan v2.2](../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md) và tài liệu này. Đối chiếu trạng thái với [Phase 0](docs/PHASE-0.md) và [Phase 1](docs/PHASE-1.md).
3. Chạy `npm test` trong `air-quality-pipeline/` với Node.js 22. Chạy `node tests/live-open-meteo.mjs` khi cần kiểm lại API công khai. Các lệnh này chạy được với môi trường không có AWS credentials.
4. Chọn task `Unassigned` trong [TASK-BOARD](docs/TASK-BOARD.md), thống nhất người nhận với nhóm và tạo nhánh riêng từ nhánh làm việc mới nhất.
5. Mở PR kèm Task ID, nội dung thay đổi và minh chứng kiểm thử. Thống nhất nhánh đích với nhóm và cập nhật TASK-BOARD cùng PROJECT-STATUS theo kết quả review.

## H. Known Issues & Blockers

- Bản draw.io và `.xml` chính thức thiếu bằng chứng. Tài liệu kiến trúc hiện tại là tham chiếu để nhóm vẽ và đối chiếu.
- Phiên kiểm thử tại máy chưa chứng minh Scheduler, S3, Athena, CloudWatch/SNS hoặc CloudFront hoạt động trên AWS. Các hạng mục đó chờ deploy được duyệt và bằng chứng chạy thực tế.
- Open-Meteo trả HTTP 200 cho `past_days=93` trong một mẫu, trong khi tài liệu công bố 0–92. Giới hạn ứng dụng vẫn là 92 ngày mỗi lần backfill. [Chi tiết mẫu](docs/PHASE-1.md#d-testing)
- Phase 2 chờ chủ dự án duyệt Phase 1. Triển khai AWS cần duyệt riêng.

## I. Change Log

| Date | Phase | Change | Contributor | Commit/PR |
|---|---|---|---|---|
| 04/12/2026 | Nền repo | Mốc `origin/main` dùng làm gốc nhánh Phase 1 | thiujt | [`fb0bf8e`](https://github.com/thiujt/AWS-Project/commit/fb0bf8e18d74555c7e00cdbe7dd47b93c044c295) |
| 04/12/2026 | Phase 0 | Lưu cấu hình nghiệm thu và minh chứng chia sẻ | Codex | [`9297760`](https://github.com/thiujt/AWS-Project/commit/9297760eab69439661a86fada12d808fae9307d2) |
| 04/12/2026 | Phase 1 | Kiểm chứng Open-Meteo và khóa contract v1 | Codex | [`1bd4b92`](https://github.com/thiujt/AWS-Project/commit/1bd4b92f2882afe1ac3847ffe4a120753937a8bb) |
