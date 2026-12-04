# Bảng công việc nhóm

Xem [PROJECT-STATUS](../PROJECT-STATUS.md) để biết tiến độ chung và [Master Plan v2.2](../../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md) để biết cổng nghiệm thu. Các mức `P0` đến `P3` là độ ưu tiên của đợt bàn giao.

Trạng thái sử dụng trong bảng là `TODO`, `IN PROGRESS`, `BLOCKED`, `IN REVIEW`, `DONE`.

| Task ID | Phase | Mô tả | Priority | Status | Owner | Dependencies | Acceptance criteria | Evidence |
|---|---|---|---|---|---|---|---|---|
| SYNC-01 | Bàn giao Phase 1 | Đối chiếu và đồng bộ nhánh Phase 1 | P0 | DONE | Unassigned | Kiểm tra thay đổi local và GitHub | Commit công khai khớp remote, bằng chứng riêng được giữ tại máy | [Mốc đã kiểm tra](https://github.com/thiujt/AWS-Project/commit/1bd4b92f2882afe1ac3847ffe4a120753937a8bb) |
| HANDOFF-01 | Bàn giao Phase 1 | Cập nhật tài liệu bàn giao và đưa vào review | P0 | IN REVIEW | Unassigned | SYNC-01 | Tài liệu mở được trên nhánh Phase 1 và nhóm có PR để review | [PROJECT-STATUS](../PROJECT-STATUS.md), [README](../../README.md) |
| PREP-01 | Phase 0 | Xác minh môi trường và các biện pháp bảo vệ chi phí | P1 | DONE | Unassigned | AWS CLI, SAM CLI và quyền tài khoản | STS/IAM, MFA TOTP, Budget, alerts và Spend Limit đã ghi nhận | [PHASE-0](PHASE-0.md) |
| DESIGN-API | Phase 1 | Kiểm chứng Open-Meteo, schema thô và dashboard v1 | P1 | DONE | Unassigned | PREP-01 | Có mẫu curl 5 thành phố, kiểm thử contract và backfill tại máy | [DATA-CONTRACT](DATA-CONTRACT.md), [Kết quả kiểm thử](PHASE-1.md#d-testing) |
| DESIGN-COST | Phase 1 | Đối chiếu dự toán với SAM | P1 | DONE | Unassigned | PREP-01 | Ước tính Sydney có kết quả lưu và số liệu đối chiếu | [COST](COST.md), [Calculator JSON](phase-0-calculator.json) |
| DRAWIO-01 | Phase 1 | Tự vẽ kiến trúc AWS trong draw.io và xuất `.xml` | P1 | TODO | Unassigned | Hợp đồng v1 và sơ đồ tham chiếu | Có cả `.drawio` và `.xml`, dùng AWS Architecture Icons theo §2.2 | [Kiến trúc tham chiếu](ARCHITECTURE.md) |
| DRAWIO-02 | Phase 1 | Đối chiếu sơ đồ chính thức với triển khai trong repo | P1 | BLOCKED | Unassigned | DRAWIO-01 | Mỗi dịch vụ, ranh giới Sydney và luồng dữ liệu khớp `template.yaml`. Lưu kết quả review. | [SAM template](../template.yaml), [PHASE-1](PHASE-1.md) |
| GATE-01 | Phase 1 | Chủ dự án duyệt kết quả Phase 1 | P1 | BLOCKED | Unassigned | DRAWIO-02 | Có xác nhận nghiệm thu Phase 1 và cho phép bắt đầu Phase 2 | [Phạm vi Phase 1](PHASE-1.md#f-acceptance) |
| INGEST-01 | Phase 2 | Chuẩn bị kiểm tra Lambda, data bucket và Scheduler | P2 | BLOCKED | Unassigned | GATE-01 | Mã và unit tests được đối chiếu với P2, sẵn sàng thu bằng chứng ingest trên AWS sau phê duyệt | [Handler](../src/ingest/app.mjs), [SAM template](../template.yaml), [tests](../tests/) |
| DEPLOY-01 | Phase 2 | Xin phê duyệt và triển khai stack ingest | P3 | BLOCKED | Unassigned | INGEST-01, chủ dự án cho phép deploy | Có phê duyệt riêng trước khi deploy. Lưu bằng chứng Scheduler ghi dữ liệu theo giờ cho năm thành phố. | [Master Plan](../../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md), [Hướng dẫn deploy](../README.md) |

Khi nhận một task `Unassigned`, cập nhật Owner và Status qua PR. Ghi kết quả kiểm thử hoặc link bằng chứng vào hàng tương ứng. Giữ cổng phê duyệt trong Master Plan khi chuyển phase.
