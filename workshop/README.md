# Workshop (mục 5 của báo cáo FCAJ) — bản nháp chung của nhóm

> **Đã thay thế (24/12/2026).** Bản chung chính thức của Proposal và Workshop là báo cáo [FCAJ-Report](https://thiujt.github.io/FCAJ-Report/) ([repo](https://github.com/thiujt/FCAJ-Report)), gồm 11 trang 5.1–5.11. Thư mục này là bản nháp 8 trang ngày 04/12, chỉ giữ để tra lịch sử; ảnh và tệp JSON minh chứng trong `static/images/5-Workshop/` vẫn được các tài liệu khác dẫn tới. Không sửa thêm nội dung ở đây.

Thư mục này chứa **mục 5 – Workshop** của báo cáo thực tập FCAJ, viết sẵn theo đúng cấu trúc template Hugo (`hugo-theme-learn`), **song ngữ**: `_index.vi.md` (tiếng Việt) và `_index.md` (tiếng Anh).

Nội dung bám theo dự án thật: lệnh, tên tài nguyên, tham số và chi phí lấy từ `air-quality-pipeline/` (SAM template, scripts, `docs/COST.md`). Trang 5.3–5.8 đồng thời là **hướng dẫn deploy từng bước**: người deploy làm theo và chụp ảnh ở đúng các chỗ đã đánh dấu.

```
workshop/
├── content/5-Workshop/          ← chép vào content/ của site Hugo cá nhân
│   ├── _index.md / _index.vi.md
│   ├── 5.1-Workshop-overview/   Tổng quan, kiến trúc, dịch vụ
│   ├── 5.2-Prerequisite/        Công cụ, tài khoản, Budget, chạy thử trên máy
│   ├── 5.3-Deploy-stack/        sam build / sam deploy, xác nhận SNS
│   ├── 5.4-Publish-and-load-data/  deploy-web, backfill, kiểm tra S3, dashboard
│   ├── 5.5-Query-with-Athena/   Workgroup, 7 câu query
│   ├── 5.6-Monitoring-and-alarms/  Logs, EMF metrics, dashboard, alarm, thử cảnh báo
│   ├── 5.7-Cost-and-security/   Chi phí, bảo mật, Well-Architected
│   └── 5.8-Cleanup/             Xoá tài nguyên, kiểm tra Billing
└── static/images/5-Workshop/    ← chép vào static/images/ của site Hugo cá nhân
```

## Cách dùng

1. Trong site Hugo cá nhân (tạo từ template FCAJ), **xoá** thư mục mẫu `content/5-Workshop/` (bài VPC endpoint) và `static/images/5-Workshop/`.
2. Chép `workshop/content/5-Workshop/` và `workshop/static/images/5-Workshop/` vào đúng vị trí tương ứng.
3. Chạy `hugo server` để xem trước. Ảnh nào chưa có sẽ hiện thành ảnh hỏng cho tới khi bạn đặt file vào.

## Lưu ý quan trọng

- **Viết lại bằng lời của nhóm.** Template FCAJ yêu cầu không sao chép nguyên văn. Đây là bản nháp để nhóm sửa, bổ sung trải nghiệm thực tế (lỗi gặp phải, cách xử lý, số liệu đo được), không phải bản nộp cuối.
- **Sơ đồ kiến trúc phải do nhóm tự vẽ** bằng draw.io với AWS Architecture Icons, xuất `.xml` (task `DRAWIO-01`). Tham khảo `air-quality-pipeline/docs/ARCHITECTURE.md`. Xuất thêm một ảnh PNG đặt vào `5.1-Workshop-overview/architecture.png`.
- **Che số tài khoản AWS (Account ID), email và mọi thông tin xác thực** trong ảnh chụp.
- Nếu khi deploy có bước làm khác hướng dẫn (lệnh, tên tài nguyên, lỗi), sửa luôn trang tương ứng cho khớp thực tế.

## Danh sách ảnh cần chụp (27 ảnh)

Đặt file đúng tên và thư mục dưới `static/images/5-Workshop/`. Đánh dấu khi xong.

| | File | Chụp gì | Khi nào |
|---|---|---|---|
| ☐ | `5.1-Workshop-overview/architecture.png` | Sơ đồ kiến trúc nhóm tự vẽ (xuất PNG từ draw.io) | Sau khi vẽ xong |
| ☐ | `5.2-Prerequisite/sts-identity.png` | Kết quả `aws sts get-caller-identity` (che Account ID) | Trước khi deploy |
| ☐ | `5.2-Prerequisite/budget.png` | AWS Budget `fcaj-workshop-monthly` với 2 cảnh báo $5/$10 | Trước khi deploy |
| ☐ | `5.2-Prerequisite/npm-test.png` | Terminal chạy `npm test`, tất cả pass | Bất kỳ lúc nào |
| ☑ | `5.2-Prerequisite/local-dashboard.png` | Dashboard chạy trên máy (`dev-server --live`) | **Đã có sẵn** |
| ☐ | `5.3-Deploy-stack/sam-build.png` | `sam validate --lint` và `sam build` thành công | Lúc deploy |
| ☐ | `5.3-Deploy-stack/changeset.png` | Danh sách tài nguyên trong change set trước khi gõ `y` | Lúc deploy |
| ☐ | `5.3-Deploy-stack/outputs.png` | Outputs của stack sau khi deploy | Lúc deploy |
| ☐ | `5.3-Deploy-stack/cloudformation.png` | Stack `aqi-pipeline` trạng thái `CREATE_COMPLETE` (tab Resources) | Sau deploy |
| ☐ | `5.3-Deploy-stack/sns-confirm.png` | Trang "Subscription confirmed" của SNS | Sau deploy |
| ☐ | `5.4-Publish-and-load-data/deploy-web.png` | Kết quả `node scripts/deploy-web.mjs` | Sau deploy |
| ☐ | `5.4-Publish-and-load-data/backfill.png` | Kết quả `node scripts/backfill.mjs` | Sau deploy |
| ☐ | `5.4-Publish-and-load-data/s3-raw.png` | S3 data bucket: các thư mục `city=.../dt=...` | Sau backfill |
| ☐ | `5.4-Publish-and-load-data/dashboard.png` | Dashboard mở qua `WebsiteUrl` (thấy rõ địa chỉ CloudFront) | Sau backfill |
| ☐ | `5.4-Publish-and-load-data/scheduler.png` | EventBridge Scheduler `aqi-pipeline-hourly` đang Enabled | Sau deploy |
| ☐ | `5.5-Query-with-Athena/workgroup.png` | Athena chọn workgroup `aqi-pipeline-wg`, database `aqi_db` | Sau backfill |
| ☐ | `5.5-Query-with-Athena/q1.png` | Kết quả Q1 (thấy dòng Data scanned) | Sau backfill |
| ☐ | `5.5-Query-with-Athena/q5.png` | Kết quả Q5 (số ngày vượt WHO) | Sau backfill |
| ☐ | `5.6-Monitoring-and-alarms/logs.png` | Log group `/aws/lambda/aqi-pipeline-ingest`, một lần chạy | Sau vài giờ chạy |
| ☐ | `5.6-Monitoring-and-alarms/metrics.png` | Metric `AQIPipeline` → `USAQI` theo City | Sau vài giờ chạy |
| ☐ | `5.6-Monitoring-and-alarms/ops-dashboard.png` | CloudWatch dashboard `aqi-pipeline-ops` | Sau 1 ngày chạy |
| ☐ | `5.6-Monitoring-and-alarms/alarms.png` | Danh sách 8 alarm `aqi-pipeline-*` | Sau deploy |
| ☐ | `5.6-Monitoring-and-alarms/alarm-email.png` | Email "ALARM: ..." nhận được (che email) | Khi thử cảnh báo |
| ☐ | `5.7-Cost-and-security/pricing-calculator.png` | Workload estimate `FCAJ-AQI-Pipeline-Sydney-Phase-0` | Đã làm ở Phase 0 |
| ☐ | `5.7-Cost-and-security/billing.png` | Billing / Cost Explorer trong thời gian chạy | Trước cleanup |
| ☐ | `5.8-Cleanup/cleanup.png` | Kết quả `node scripts/cleanup.mjs` | Cuối cùng |
| ☐ | `5.8-Cleanup/stack-deleted.png` | CloudFormation không còn stack `aqi-pipeline` | Cuối cùng |
