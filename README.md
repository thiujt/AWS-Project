# Vietnam Air Quality — FCAJ Workshop (nhóm)

Data pipeline serverless trên AWS: thu thập chất lượng không khí 5 thành phố mỗi giờ → lưu S3 → phân tích bằng Athena → web dashboard công khai qua CloudFront → giám sát/cảnh báo bằng CloudWatch + SNS.

| Thư mục / file | Nội dung |
|---|---|
| [`AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md`](AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md) | Plan tổng: kiến trúc, chi phí, test, roadmap, đề cương Workshop |
| [`air-quality-pipeline/`](air-quality-pipeline/) | Source code + hạ tầng (AWS SAM) — **hướng dẫn deploy ở [README](air-quality-pipeline/README.md)** |
| [`air-quality-pipeline/PROJECT-STATUS.md`](air-quality-pipeline/PROJECT-STATUS.md) | Tiến độ, bằng chứng kiểm thử và bàn giao nhóm |
| [`air-quality-pipeline/docs/DATA-CONTRACT.md`](air-quality-pipeline/docs/DATA-CONTRACT.md) | Định dạng dữ liệu S3 / dashboard.json / metrics |

## Trạng thái — Phase 1 — PARTIAL (04/12/2026)

Phase 0 đã xác minh profile `fcaj-workshop`, project **Try Catch Finally** tại `ap-southeast-2` (Sydney), quyền IAM qua mô phỏng, đăng ký MFA, Budget $10/tháng và email của hai cảnh báo $5/$10. Workload estimate Sydney đã lưu và đối chiếu với SAM, khoảng $6,21/tháng. Chủ dự án sẽ phê duyệt riêng việc triển khai. Xem [báo cáo Phase 0](air-quality-pipeline/docs/PHASE-0.md) và [dự toán Sydney](air-quality-pipeline/docs/COST.md).

Phase 1 đã kiểm chứng Open-Meteo bằng curl cho năm thành phố và chốt contract dashboard v1. Hồ sơ còn chờ bản draw.io tự vẽ và chủ dự án duyệt trước P2. Xem [báo cáo Phase 1](air-quality-pipeline/docs/PHASE-1.md).

**Đã xong và đã kiểm thử trên máy (chưa deploy lên AWS):**
- Lambda Node.js 22 (`hourly` + `backfill`) — 34/34 tests PASS ở Phase 1, chạy thử với API Open-Meteo thật OK.
- `template.yaml` (SAM): S3 ×2 private, CloudFront + OAC, IAM least privilege, EventBridge Scheduler, Glue + Athena workgroup, 8 CloudWatch alarms, SNS, CloudWatch dashboard — `sam validate --lint` và `sam build` OK.
- 7 câu query Athena (`athena/queries/`).
- Web dashboard (HTML/CSS/JS + Chart.js) — đã kiểm tra trên trình duyệt 320–1920 px, không lỗi CSP.
- Script: `deploy-web`, `backfill`, `cleanup`, `dev-server`.

**Chưa làm / việc tiếp theo:**
1. Hoàn thiện bản draw.io để duyệt Phase 1. Chủ dự án phê duyệt riêng trước khi chạy bất kỳ thao tác triển khai nào.
2. `sam build` → `sam deploy --guided` (nhập email nhận cảnh báo) → xác nhận email SNS.
3. `node scripts/deploy-web.mjs` → `node scripts/backfill.mjs` → mở `WebsiteUrl`.
4. Kiểm tra trên AWS thật: alarms, metric EMF, Athena query, test lỗi (xem README trong `air-quality-pipeline/`).
5. Đối chiếu dự toán với Billing sau khi stack chạy.
6. Website Workshop VI/EN theo template FCAJ; video demo; cleanup.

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
