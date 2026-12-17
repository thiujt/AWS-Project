# Workshop (mục 5 của báo cáo FCAJ) — bản nháp chung của nhóm

Thư mục này chứa **mục 5 – Workshop** của báo cáo thực tập FCAJ, viết sẵn theo đúng cấu trúc template Hugo (`hugo-theme-learn`), **song ngữ**: `_index.vi.md` (tiếng Việt) và `_index.md` (tiếng Anh).

Nội dung bám theo dự án thật. Bản nháp ngày 17/12/2026 đã bổ sung triển khai 34 điểm tại Sydney, backfill 90 ngày, kết quả Athena, kiểm thử desktop/mobile và kết quả CloudWatch → SNS. Mục Heartbeat ghi rõ kết quả của alarm thử tại Sydney và cấu hình production ở lần kiểm tra. [Nghiệm thu triển khai](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026) · [Kiểm thử Phase 6–7](https://github.com/thiujt/AWS-Project/blob/78f9ad33ec5faa0a18e9be41a037be910e935b5c/air-quality-pipeline/docs/PHASE-6-7-CHECKLIST.md)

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
3. Chạy `hugo server` bằng phiên bản Hugo của template FCAJ (`0.134.3`) để xem trước cả hai ngôn ngữ.
4. Khi có ảnh đã che thông tin cần thiết, chép vào đường dẫn trong bảng rồi bỏ `<!--` và `-->` ở dòng ảnh tương ứng trong cả hai bản ngôn ngữ. Những dòng ảnh còn chờ được đặt trong chú thích Markdown để bản xem trước hiển thị các ảnh đã có.

## Lưu ý quan trọng

- **Viết lại bằng lời của nhóm.** Template FCAJ yêu cầu không sao chép nguyên văn. Đây là bản nháp để nhóm sửa, bổ sung trải nghiệm thực tế (lỗi gặp phải, cách xử lý, số liệu đo được), không phải bản nộp cuối.
- **Sơ đồ kiến trúc phải do nhóm tự vẽ** bằng draw.io với AWS Architecture Icons, xuất `.xml` (task `DRAWIO-01`). Tham khảo `air-quality-pipeline/docs/ARCHITECTURE.md`. Xuất thêm một ảnh PNG đặt vào `5.1-Workshop-overview/architecture.png`.
- **Che số tài khoản AWS (Account ID), email và mọi thông tin xác thực** trong ảnh chụp.
- Nếu khi deploy có bước làm khác hướng dẫn (lệnh, tên tài nguyên, lỗi), sửa luôn trang tương ứng cho khớp thực tế.

## Danh sách ảnh cần chụp (27 ảnh)

Đặt file đúng tên và thư mục dưới `static/images/5-Workshop/`. Hiện có **2/27 ảnh** trong thư mục này. Số liệu Billing tuần đầu, sơ đồ nộp và ảnh cleanup sẽ bổ sung theo tiến độ nghiệm thu.

| | File | Chụp gì | Khi nào |
|---|---|---|---|
| ☐ | `5.1-Workshop-overview/architecture.png` | Sơ đồ kiến trúc nhóm tự vẽ (xuất PNG từ draw.io) | Sau khi vẽ xong |
| ☐ | `5.2-Prerequisite/sts-identity.png` | Kết quả `aws sts get-caller-identity` (che Account ID) | Trước khi deploy |
| ☐ | `5.2-Prerequisite/budget.png` | AWS Budget `fcaj-workshop-monthly` với 2 cảnh báo $5/$10 | Trước khi deploy |
| ☐ | `5.2-Prerequisite/npm-test.png` | Terminal chạy `npm test`, tất cả pass | Bất kỳ lúc nào |
| ☑ | `5.2-Prerequisite/local-dashboard.png` | Dashboard bản thử nghiệm năm điểm chạy trên máy, chụp ngày 04/12 | **Đã có sẵn** |
| ☐ | `5.3-Deploy-stack/sam-build.png` | `sam validate --lint` và `sam build` thành công | Lúc deploy |
| ☐ | `5.3-Deploy-stack/changeset.png` | Danh sách tài nguyên trong change set trước khi gõ `y` | Lúc deploy |
| ☐ | `5.3-Deploy-stack/outputs.png` | Outputs của stack sau khi deploy | Lúc deploy |
| ☐ | `5.3-Deploy-stack/cloudformation.png` | Stack `aqi-pipeline` trạng thái `CREATE_COMPLETE` (tab Resources) | Sau deploy |
| ☐ | `5.3-Deploy-stack/sns-confirm.png` | Trang "Subscription confirmed" của SNS | Sau deploy |
| ☐ | `5.4-Publish-and-load-data/deploy-web.png` | Kết quả `node scripts/deploy-web.mjs` | Sau deploy |
| ☐ | `5.4-Publish-and-load-data/backfill.png` | Kết quả `node scripts/backfill.mjs` | Sau deploy |
| ☐ | `5.4-Publish-and-load-data/s3-raw.png` | S3 data bucket: các thư mục `city=.../dt=...` | Sau backfill |
| ☑ | `5.4-Publish-and-load-data/dashboard.png` | Dashboard CloudFront 34 điểm chụp ngày 15/12. Đường dẫn công khai nằm trong mục 5.4 | Sau backfill |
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
