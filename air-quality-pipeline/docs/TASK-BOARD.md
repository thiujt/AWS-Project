# Bảng công việc nhóm

Xem [PROJECT-STATUS](../PROJECT-STATUS.md) để biết tiến độ chung và [Master Plan v2.2](../../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md) để biết cổng nghiệm thu. Các mức `P0` đến `P3` là độ ưu tiên của đợt bàn giao.

Trạng thái sử dụng trong bảng là `TODO`, `IN PROGRESS`, `BLOCKED`, `IN REVIEW`, `DONE`.

| Task ID | Phase | Mô tả | Priority | Status | Owner | Dependencies | Acceptance criteria | Evidence |
|---|---|---|---|---|---|---|---|---|
| SYNC-01 | Bàn giao Phase 1 | Đối chiếu và đồng bộ nhánh Phase 1 | P0 | DONE | Unassigned | Kiểm tra thay đổi local và GitHub | Commit công khai khớp remote, bằng chứng riêng được giữ tại máy | [Mốc đã kiểm tra](https://github.com/thiujt/AWS-Project/commit/1bd4b92f2882afe1ac3847ffe4a120753937a8bb) |
| HANDOFF-01 | Bàn giao Phase 1 | Cập nhật tài liệu bàn giao và đưa vào review | P0 | DONE | HoangBuuGCS220552 | SYNC-01 | Tài liệu mở được trên nhánh Phase 1 và nhóm có PR để review | [PR #1 đã merge](https://github.com/thiujt/AWS-Project/pull/1) |
| UI-01 | Web | Thiết kế lại giao diện dashboard (khối AQI nổi bật, font tự host) | P1 | DONE | thiujt | DESIGN-API | Không tràn ngang 320–1920 px, không lỗi CSP/JS, giữ nguyên contract `dashboard.json` và mọi chức năng | [`a14b7f7`](https://github.com/thiujt/AWS-Project/commit/a14b7f79ccbaee62f9a1273503244e806f65b6ce) |
| REPORT-01 | Báo cáo | Bản nháp mục 5 – Workshop VI/EN theo template FCAJ | P1 | DONE | thiujt | DESIGN-COST | 8 trang × 2 ngôn ngữ, build được với Hugo 0.134.3, có danh sách ảnh cần chụp | [`workshop/`](../../workshop/), [`e77d0b9`](https://github.com/thiujt/AWS-Project/commit/e77d0b9bc41e0da0134c6405f5f6f04cfce3496b) |
| AWS-LOGIN-01 | Phase 2 | Đăng nhập AWS trên máy deploy: `aws login --profile fcaj-workshop --region ap-southeast-2` | P0 | TODO | thiujt | Tài khoản có quyền vào project Try Catch Finally | `aws sts get-caller-identity` trả về đúng project; chỉ một người deploy | [Workshop 5.2](../../workshop/content/5-Workshop/5.2-Prerequisite/) |
| PREP-01 | Phase 0 | Xác minh môi trường và các biện pháp bảo vệ chi phí | P1 | DONE | Unassigned | AWS CLI, SAM CLI và quyền tài khoản | STS/IAM, MFA TOTP, Budget, alerts và Spend Limit đã ghi nhận | [PHASE-0](PHASE-0.md) |
| DESIGN-API | Phase 1 | Kiểm chứng Open-Meteo, schema thô và dashboard v1 | P1 | DONE | Unassigned | PREP-01 | Có mẫu curl 5 thành phố, kiểm thử contract và backfill tại máy | [DATA-CONTRACT](DATA-CONTRACT.md), [Kết quả kiểm thử](PHASE-1.md#d-testing) |
| DESIGN-COST | Phase 1 | Đối chiếu dự toán với SAM | P1 | DONE | Unassigned | PREP-01 | Ước tính Sydney có kết quả lưu và số liệu đối chiếu | [COST](COST.md), [Calculator JSON](phase-0-calculator.json) |
| DRAWIO-01 | Phase 1 | Tự vẽ kiến trúc AWS trong draw.io và xuất `.xml` | P1 | TODO | Unassigned | Hợp đồng v1 và sơ đồ tham chiếu | Có cả `.drawio` và `.xml`, dùng AWS Architecture Icons theo §2.2 | [Kiến trúc tham chiếu](ARCHITECTURE.md) |
| DRAWIO-02 | Phase 1 | Đối chiếu sơ đồ chính thức với triển khai trong repo | P1 | BLOCKED | Unassigned | DRAWIO-01 | Mỗi dịch vụ, ranh giới Sydney và luồng dữ liệu khớp `template.yaml`. Lưu kết quả review. | [SAM template](../template.yaml), [PHASE-1](PHASE-1.md) |
| GATE-01 | Phase 1 | Chủ dự án duyệt kết quả Phase 1 | P1 | BLOCKED | Unassigned | DRAWIO-02 | Có xác nhận nghiệm thu Phase 1 và cho phép bắt đầu Phase 2 | [Phạm vi Phase 1](PHASE-1.md#f-acceptance) |
| INGEST-01 | Phase 2 | Chuẩn bị kiểm tra Lambda, data bucket và Scheduler | P2 | BLOCKED | Unassigned | GATE-01 | Mã và unit tests được đối chiếu với P2, sẵn sàng thu bằng chứng ingest trên AWS sau phê duyệt | [Handler](../src/ingest/app.mjs), [SAM template](../template.yaml), [tests](../tests/) |
| DEPLOY-01 | Phase 2 | Xin phê duyệt và triển khai stack (`sam build` → `sam deploy` → xác nhận SNS → `deploy-web` → `backfill`) | P1 | BLOCKED | thiujt | AWS-LOGIN-01, GATE-01 | Stack `CREATE_COMPLETE`; website chạy qua `WebsiteUrl`; dữ liệu 90 ngày trên S3; Scheduler ghi dữ liệu theo giờ cho năm thành phố | [Workshop 5.3 – 5.4](../../workshop/content/5-Workshop/) |
| VERIFY-01 | Phase 3–5 | Kiểm tra trên AWS thật: Athena 7 query, logs, EMF metrics, dashboard vận hành, thử alarm + email | P1 | BLOCKED | Unassigned | DEPLOY-01 | Mỗi hạng mục có ảnh chụp theo danh sách | [Workshop 5.5 – 5.6](../../workshop/content/5-Workshop/) |
| RUN-01 | Phase 6 | Chạy liên tục ≈ 1 tuần, theo dõi alarm và chi phí | P2 | BLOCKED | Unassigned | DEPLOY-01 | Dashboard cập nhật mỗi giờ; Billing khớp dự toán ~$6,21/tháng | [COST](COST.md) |
| REPORT-02 | Báo cáo | Chụp đủ 27 ảnh, sửa Workshop theo thực tế, viết lại bằng lời của nhóm; mỗi người chép mục 5 vào site Hugo cá nhân | P2 | BLOCKED | Cả nhóm | DRAWIO-01, VERIFY-01 | Không còn ảnh thiếu; nội dung khớp lần deploy thật | [workshop/README](../../workshop/README.md) |
| DEMO-01 | Phase 8 | Quay video demo / chuẩn bị live demo | P2 | BLOCKED | Unassigned | RUN-01 | Video thể hiện dashboard, Athena, alarm, cleanup | – |
| CLEANUP-01 | Phase 8 | Chụp Billing, chạy `cleanup.mjs`, chụp bằng chứng; kiểm tra Billing sau 24–48 giờ | P3 | BLOCKED | Người deploy | DEMO-01, REPORT-02 | Không còn stack/bucket/distribution/alarm của dự án; không phát sinh chi phí | [Workshop 5.8](../../workshop/content/5-Workshop/5.8-Cleanup/) |

Khi nhận một task `Unassigned`, cập nhật Owner và Status qua PR. Ghi kết quả kiểm thử hoặc link bằng chứng vào hàng tương ứng. Giữ cổng phê duyệt trong Master Plan khi chuyển phase.
