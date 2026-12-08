# Vietnam Air Quality — FCAJ Workshop (nhóm)

Data pipeline serverless trên AWS thu thập chất lượng không khí theo giờ, lưu dữ liệu vào S3, phân tích bằng Athena và phục vụ dashboard qua CloudFront. Bản mở rộng bổ sung một điểm đại diện cho mỗi tỉnh, thành. [Phạm vi 34 địa phương](air-quality-pipeline/docs/VIETNAM-COVERAGE.md)

| Thư mục / file | Nội dung |
|---|---|
| [`AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md`](AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md) | Plan tổng: kiến trúc, chi phí, test, roadmap, đề cương Workshop |
| [`air-quality-pipeline/`](air-quality-pipeline/) | Source code + hạ tầng (AWS SAM) — **hướng dẫn deploy ở [README](air-quality-pipeline/README.md)** |
| [`air-quality-pipeline/PROJECT-STATUS.md`](air-quality-pipeline/PROJECT-STATUS.md) | Tiến độ, bằng chứng kiểm thử và bàn giao nhóm |
| [`air-quality-pipeline/docs/DATA-CONTRACT.md`](air-quality-pipeline/docs/DATA-CONTRACT.md) | Định dạng dữ liệu S3 / dashboard.json / metrics |
| [`air-quality-pipeline/docs/TASK-BOARD.md`](air-quality-pipeline/docs/TASK-BOARD.md) | Bảng việc của nhóm: ai làm gì, trạng thái, phụ thuộc |
| [`workshop/`](workshop/) | **Mục 5 – Workshop** của báo cáo FCAJ (VI/EN, Hugo) + [danh sách 27 ảnh cần chụp](workshop/README.md) |

## Trạng thái — Phase 1 PASS, sẵn sàng deploy (04/12/2026)

Phase 0 đã xác minh profile `fcaj-workshop`, project **Try Catch Finally** tại `ap-southeast-2` (Sydney), quyền IAM qua mô phỏng, đăng ký MFA, Budget $10/tháng và email của hai cảnh báo $5/$10. Workload estimate Sydney đã lưu và đối chiếu với SAM, khoảng $6,21/tháng. Chủ dự án sẽ phê duyệt riêng việc triển khai. Xem [báo cáo Phase 0](air-quality-pipeline/docs/PHASE-0.md) và [dự toán Sydney](air-quality-pipeline/docs/COST.md).

Phase 1 đã kiểm chứng Open-Meteo cho năm thành phố, chốt contract dashboard v1 và kiểm tra bản draw.io/XML kỹ thuật. Chủ dự án đã duyệt Phase 1 và cho phép deploy (04/12); bản sơ đồ nộp FCAJ do nhóm tự chỉnh ở giai đoạn báo cáo. [Báo cáo Phase 1](air-quality-pipeline/docs/PHASE-1.md) · [Sơ đồ](air-quality-pipeline/docs/ARCHITECTURE.md) · [Tiến độ dự án](air-quality-pipeline/PROJECT-STATUS.md)

**Đã xong và đã kiểm thử trên máy (chưa deploy lên AWS):**
- Lambda Node.js 22 (`hourly` + `backfill`) — bộ kiểm thử Phase 1 đạt 38/38, đã chạy thử với API Open-Meteo thật trong đợt bàn giao.
- `template.yaml` (SAM): S3 ×2 private, CloudFront + OAC, IAM least privilege, EventBridge Scheduler, Glue + Athena workgroup, 8 CloudWatch alarms, SNS, CloudWatch dashboard — `sam validate --lint` và `sam build` OK.
- 7 câu query Athena (`athena/queries/`).
- Web dashboard (HTML/CSS/JS + Chart.js), **giao diện mới** (khối AQI nổi bật theo màu mức ô nhiễm, font Bricolage Grotesque + Be Vietnam Pro tự host) — đã kiểm tra trên trình duyệt 320–1920 px, không lỗi CSP/JS.
- Script: `deploy-web`, `backfill`, `cleanup`, `dev-server`.
- **Bản nháp mục 5 – Workshop** của báo cáo (8 trang × VI/EN) trong [`workshop/`](workshop/), build thử OK với Hugo 0.134.3 (phiên bản template FCAJ dùng).

**Kế hoạch tiếp theo** (chi tiết và người nhận ở [TASK-BOARD](air-quality-pipeline/docs/TASK-BOARD.md)). Phase 1 đã duyệt, deploy đã được phép. Ai trong nhóm deploy cũng được, làm trên máy của mình, nhưng **nhận lượt trước** để mỗi lúc chỉ một người thao tác với stack chung. **Làm xong phần kỹ thuật (1–4) rồi mới làm báo cáo (5–8).** Người giữ lượt hiện tại và quy tắc ở [PROJECT-STATUS §G.0](air-quality-pipeline/PROJECT-STATUS.md#g0-lượt-làm-việc-hiện-tại-041226).

| # | Việc | Ai | Ghi chú |
|---|---|---|---|
| ✅ | Đăng nhập AWS, kiểm tra `sam validate`/`sam build`, merge PR #2, duyệt Phase 1 và cho phép deploy | thiujt | Xong 04/12; chưa có stack nào trên AWS |
| 1 | **Đang làm:** deploy theo [workshop 5.3 → 5.4](workshop/content/5-Workshop/): `sam build` → `sam deploy` → xác nhận email SNS → `deploy-web` → `backfill` | Ai cũng được, **nhận lượt trước** | Bắt đầu tính phí (~$6/tháng); dùng email cảnh báo chung của nhóm |
| 2 | Kiểm tra trên AWS thật (workshop 5.5 → 5.6): Athena 7 query, logs, metrics, dashboard, thử alarm + email | Người giữ lượt | Chụp ảnh ngay khi làm theo [danh sách](workshop/README.md), lưu trên máy |
| 3 | Chạy liên tục **≈ 1 tuần**, theo dõi alarm, chi phí, sửa lỗi phát sinh | Người giữ lượt | Có dữ liệu thật cho demo |
| 4 | Quay video demo / chuẩn bị live demo | Nhóm | Trước cleanup |
| 5 | Tự vẽ sơ đồ kiến trúc draw.io, xuất `.drawio` + `.xml` + PNG, đối chiếu với SAM | Nhóm | Bắt buộc của FCAJ; tham khảo [ARCHITECTURE](air-quality-pipeline/docs/ARCHITECTURE.md) |
| 6 | Đưa đủ 27 ảnh vào repo, sửa nội dung Workshop theo thực tế và **viết lại bằng lời của nhóm** | Cả nhóm | FCAJ không cho sao chép nguyên văn |
| 7 | Chép mục 5 vào site Hugo cá nhân của từng người; mỗi người tự viết Worklog, Proposal, Blog, Event, Tự đánh giá, Feedback | Từng người | Xem [workshop/README](workshop/README.md) |
| 8 | Chụp Billing, chạy `cleanup`, chụp bằng chứng đã xoá; kiểm tra Billing sau 24–48 giờ | Người giữ lượt cuối | Chỉ khi cả nhóm đồng ý; Workshop 5.7 – 5.8 |

## Start Here for Team Members

1. Mở [PROJECT-STATUS](air-quality-pipeline/PROJECT-STATUS.md) để xem nhánh bàn giao, cổng còn thiếu và lệnh clone. Đọc [Master Plan v2.2](AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md), [Phase 0](air-quality-pipeline/docs/PHASE-0.md) và [Phase 1](air-quality-pipeline/docs/PHASE-1.md).
2. Chọn task `Unassigned` trong [TASK-BOARD](air-quality-pipeline/docs/TASK-BOARD.md) và thống nhất với nhóm trước khi nhận việc.
3. Tạo nhánh riêng từ nhánh đang làm việc, chạy kiểm thử phù hợp và mở PR kèm Task ID, kết quả kiểm thử và cập nhật tiến độ.

## Chạy thử trên máy (không cần AWS)

```bash
cd air-quality-pipeline
node --test "tests/**/*.test.mjs"
node scripts/dev-server.mjs --live     # mở http://localhost:5173
```

Yêu cầu: Node.js 22+. Để deploy cần thêm AWS CLI v2 và AWS SAM CLI.

## Quy tắc bảo mật cho cả nhóm

- **Không commit** access key, file `.pem`, `.env`, `samconfig.toml` (đã có trong `.gitignore`).
- Dùng phiên đăng nhập có MFA cho project và thông tin xác thực ngắn hạn.
- Không đưa key/secret vào ảnh chụp màn hình trong báo cáo.
- Xong lab phải chạy `node scripts/cleanup.mjs` để tránh phát sinh chi phí.
