# Vietnam Air Quality — Serverless Data Pipeline trên AWS

Pipeline serverless thu thập chỉ số chất lượng không khí (dữ liệu mô hình CAMS qua Open-Meteo) mỗi giờ cho 34 điểm đại diện của 34 tỉnh, thành Việt Nam. Dữ liệu lưu trên S3, truy vấn bằng Athena và hiển thị trên một dashboard công khai qua CloudFront. CloudWatch và SNS lo giám sát và gửi email cảnh báo.

[Dashboard](https://d24mmvmp0on6hb.cloudfront.net/) · [Báo cáo Workshop VI/EN](https://thiujt.github.io/FCAJ-Report/) · [Video demo 05:12](https://github.com/thiujt/AWS-Project/blob/ddb9591e143b94d0f075a0b7a0f035bc6e8b55cb/workshop/demo.mp4)

![Kiến trúc](air-quality-pipeline/docs/architecture.png)

## Dịch vụ AWS

| Thành phần | Dịch vụ |
|---|---|
| Lịch chạy mỗi giờ | Amazon EventBridge Scheduler |
| Thu thập và xử lý | AWS Lambda (Node.js 22, arm64) |
| Lưu dữ liệu thô và trang web | Amazon S3 (hai bucket private) |
| Phân tích | Amazon Athena, AWS Glue Data Catalog (partition projection) |
| Phục vụ dashboard | Amazon CloudFront với Origin Access Control |
| Giám sát | Amazon CloudWatch (Logs, metric EMF, 8 alarm, dashboard), Amazon SNS |
| Hạ tầng dưới dạng mã | AWS SAM / CloudFormation |

Stack chạy tại Region Sydney (`ap-southeast-2`) từ 14/12/2026. Cost Explorer ghi nhận 0,065 USD trước credits cho 7 ngày 15–21/12/2026 ([đối chiếu chi phí](air-quality-pipeline/docs/COST.md)).

## Cấu trúc thư mục

| Đường dẫn | Nội dung |
|---|---|
| [`air-quality-pipeline/template.yaml`](air-quality-pipeline/template.yaml) | Toàn bộ hạ tầng (AWS SAM) |
| [`air-quality-pipeline/src/ingest/`](air-quality-pipeline/src/ingest/) | Lambda thu thập, chế độ `hourly` và `backfill` |
| [`air-quality-pipeline/web/`](air-quality-pipeline/web/) | Dashboard tĩnh (HTML/CSS/JS, Chart.js tự host) |
| [`air-quality-pipeline/athena/queries/`](air-quality-pipeline/athena/queries/) | 7 truy vấn phân tích Q1–Q7 |
| [`air-quality-pipeline/scripts/`](air-quality-pipeline/scripts/) | `deploy-web`, `backfill`, `cleanup`, `dev-server` |
| [`air-quality-pipeline/tests/`](air-quality-pipeline/tests/) | Kiểm thử `node:test`, chạy offline |
| [`air-quality-pipeline/docs/`](air-quality-pipeline/docs/) | Kiến trúc, hợp đồng dữ liệu, chi phí, biên bản kiểm thử |

## Chạy thử trên máy (không cần AWS)

Yêu cầu Node.js 22+.

```bash
cd air-quality-pipeline
npm test
node scripts/dev-server.mjs --live     # mở http://localhost:5173
```

## Triển khai và dọn dẹp

Cần thêm AWS CLI v2 và AWS SAM CLI. Các bước chi tiết ở [air-quality-pipeline/README.md](air-quality-pipeline/README.md).

```bash
cd air-quality-pipeline
sam build
sam deploy --guided
node scripts/deploy-web.mjs
node scripts/backfill.mjs
# khi không dùng nữa
node scripts/cleanup.mjs
```

## Tài liệu

- [Kiến trúc và luồng dữ liệu](air-quality-pipeline/docs/ARCHITECTURE.md)
- [Hợp đồng dữ liệu](air-quality-pipeline/docs/DATA-CONTRACT.md)
- [Phạm vi 34 địa phương](air-quality-pipeline/docs/VIETNAM-COVERAGE.md)
- [Dự toán và chi phí thực tế](air-quality-pipeline/docs/COST.md)
- [Biên bản triển khai 14/12/2026](air-quality-pipeline/docs/PHASE-2-CHECKLIST.md)
- [Kiểm thử dashboard, bảo mật, alarm và chi phí](air-quality-pipeline/docs/PHASE-6-7-CHECKLIST.md)
- [Rà soát giao diện và hiệu năng](air-quality-pipeline/docs/UI-SKY-REVIEW.md)

## Nhóm

Nhóm **nice**, chương trình First Cloud AI Journey (FCAJ) 2026: Nguyễn Tuấn Hưng ([thiujt](https://github.com/thiujt)), Lâm Hoàng Bửu ([HoangBuuGCS220552](https://github.com/HoangBuuGCS220552)).

Không commit access key, `.env` hay `samconfig.toml`. Dữ liệu từ [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api), dùng phi thương mại.
