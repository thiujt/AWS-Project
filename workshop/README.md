# Workshop (mục 5 của báo cáo FCAJ) — bản nháp chung của nhóm

Thư mục này chứa **mục 5 – Workshop** của báo cáo thực tập FCAJ, viết sẵn theo đúng cấu trúc template Hugo (`hugo-theme-learn`), **song ngữ**: `_index.vi.md` (tiếng Việt) và `_index.md` (tiếng Anh).

Nhóm triển khai 34 điểm tại Sydney, nạp dữ liệu lịch sử 90 ngày và dùng Athena để kiểm tra dữ liệu. Hai bản Workshop ghi lại những gì nhóm thấy khi chạy, từ số phân vùng trong S3 đến thời gian Heartbeat báo lỗi và phục hồi. [Nghiệm thu triển khai](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026) · [Kiểm thử Phase 6–7](https://github.com/thiujt/AWS-Project/blob/78f9ad33ec5faa0a18e9be41a037be910e935b5c/air-quality-pipeline/docs/PHASE-6-7-CHECKLIST.md)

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

## Danh sách 27 minh chứng

Đã có hình cho **20/27 mục**, gồm hai ảnh chụp dashboard và 18 hình trình bày đầu ra đã xác minh. Các hình lấy từ dữ liệu AWS ghi nguồn ngay trong ảnh. Nhóm chỉ đọc lại cấu hình, lịch sử truy vấn và log, đồng thời bỏ các trường chứa thông tin tài khoản hoặc người nhận. [Dữ liệu nguồn đã lọc](static/images/5-Workshop/checks-2026-12-17.json)

Không truy xuất lại được change set đã thực thi. Nhật ký của lần triển khai vẫn ghi 26 tài nguyên được thêm. Các hình lịch sử của change set, lệnh backfill và email cần lấy từ người đã lưu chúng. Sơ đồ nộp, Billing tuần đầu và hai ảnh cleanup sẽ bổ sung theo tiến độ nghiệm thu. [Hồ sơ triển khai](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026)

| | File | Chụp gì | Khi nào |
|---|---|---|---|
| ☐ | `5.1-Workshop-overview/architecture.png` | Sơ đồ kiến trúc nhóm tự vẽ (xuất PNG từ draw.io) | Sau khi vẽ xong |
| ☑ | `5.2-Prerequisite/sts-identity.png` | Kết quả kiểm tra STS đã che số tài khoản | Đọc lại ngày 17/12 |
| ☑ | `5.2-Prerequisite/budget.png` | Mức Budget tháng $10 và hai ngưỡng thông báo $5/$10 từ AWS CLI | Đọc lại ngày 17/12 |
| ☑ | `5.2-Prerequisite/npm-test.png` | Trích đầu ra `npm test`, 51/51 đạt | Chạy lại ngày 17/12 |
| ☑ | `5.2-Prerequisite/local-dashboard.png` | Ảnh chụp dashboard local 34 điểm chạy `--live` | Chụp ngày 17/12 |
| ☑ | `5.3-Deploy-stack/sam-build.png` | Trích đầu ra `sam validate --lint` và `sam build` thành công | Chạy lại ngày 17/12 |
| ☐ | `5.3-Deploy-stack/changeset.png` | Danh sách tài nguyên trong change set trước khi gõ `y` | Lúc deploy |
| ☑ | `5.3-Deploy-stack/outputs.png` | Các đầu ra được chọn của stack từ AWS CLI | Đọc lại ngày 17/12 |
| ☑ | `5.3-Deploy-stack/cloudformation.png` | Stack `CREATE_COMPLETE` và số tài nguyên theo loại từ AWS CLI | Đọc lại ngày 17/12 |
| ☑ | `5.3-Deploy-stack/sns-confirm.png` | Số đăng ký SNS qua email đã xác nhận từ AWS CLI | Đọc lại ngày 17/12 |
| ☑ | `5.4-Publish-and-load-data/deploy-web.png` | Lịch sử CloudFront ghi lần làm mới cache đã hoàn tất | Lịch sử ngày 14/12 |
| ☐ | `5.4-Publish-and-load-data/backfill.png` | Kết quả `node scripts/backfill.mjs` | Sau deploy |
| ☑ | `5.4-Publish-and-load-data/s3-raw.png` | Sáu khóa S3 lịch sử của Hà Nội từ AWS CLI | Đọc lại ngày 17/12 |
| ☑ | `5.4-Publish-and-load-data/dashboard.png` | Dashboard CloudFront 34 điểm chụp ngày 15/12. Đường dẫn công khai nằm trong mục 5.4 | Sau backfill |
| ☑ | `5.4-Publish-and-load-data/scheduler.png` | Trạng thái `ENABLED` và lịch chạy từ AWS CLI | Đọc lại ngày 17/12 |
| ☑ | `5.5-Query-with-Athena/workgroup.png` | Cấu hình workgroup `aqi-pipeline-wg` và giới hạn quét | Đọc lại ngày 17/12 |
| ☑ | `5.5-Query-with-Athena/q1.png` | Mẫu kết quả Q1 đã lưu và số byte quét | Lịch sử ngày 14/12 |
| ☑ | `5.5-Query-with-Athena/q5.png` | Mẫu kết quả Q5 đã lưu của một nhóm | Lịch sử ngày 14/12 |
| ☑ | `5.6-Monitoring-and-alarms/logs.png` | Một sự kiện `run_completed` của ingest | Lượt 12:05 ngày 17/12 |
| ☑ | `5.6-Monitoring-and-alarms/metrics.png` | Các giá trị `City` của metric `USAQI` từ AWS CLI | Đọc lại ngày 17/12 |
| ☑ | `5.6-Monitoring-and-alarms/ops-dashboard.png` | Danh sách widget của dashboard từ AWS CLI | Đọc lại ngày 17/12 |
| ☑ | `5.6-Monitoring-and-alarms/alarms.png` | Trạng thái của 8 alarm từ AWS CLI | Đọc lại ngày 17/12 |
| ☐ | `5.6-Monitoring-and-alarms/alarm-email.png` | Email "ALARM: ..." nhận được (che email) | Khi thử cảnh báo |
| ☑ | `5.7-Cost-and-security/pricing-calculator.png` | Trích file xuất Pricing Calculator của kịch bản năm điểm | Hồ sơ Phase 0 |
| ☐ | `5.7-Cost-and-security/billing.png` | Billing / Cost Explorer trong thời gian chạy | Trước cleanup |
| ☐ | `5.8-Cleanup/cleanup.png` | Kết quả `node scripts/cleanup.mjs` | Cuối cùng |
| ☐ | `5.8-Cleanup/stack-deleted.png` | CloudFormation không còn stack `aqi-pipeline` | Cuối cùng |
