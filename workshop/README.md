# Báo cáo thực tập FCAJ — bản duyệt của nhóm

Thư mục này chứa báo cáo Hugo song ngữ trên [template FCAJ](https://github.com/thienluhoan/fcj-workshop-template). Proposal và Workshop dùng nội dung của dự án. Trang đầu, Nhật ký 12 tuần, Bài viết, Sự kiện, Tự đánh giá và Góp ý có cấu trúc để sinh viên điền theo hồ sơ cá nhân. Xem [quy định Workshop](https://hcm-rules.awsfcaj.com/3-project/) để đối chiếu trước khi nộp.

[Bản duyệt nhanh](QUICK-REVIEW.md) · [Tóm tắt nhóm](summary.md) · [Báo cáo VI](https://d24mmvmp0on6hb.cloudfront.net/workshop/fcaj/vi/index.html) · [Report EN](https://d24mmvmp0on6hb.cloudfront.net/workshop/fcaj/en/index.html) · [Video](demo.mp4)

Ngày 23/12, nhóm xuất bản bản đọc gộp của mục Workshop để duyệt nhanh. Bản Hugo dùng chung các nội dung và minh chứng đó, có menu theo mẫu và trang riêng cho mỗi bước. Thông tin nhận dạng cá nhân và minh chứng chưa có được để dành cho hồ sơ nộp của từng người. Lưu bản nguồn trước khi dọn stack chính.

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

### Dựng bản duyệt bằng Hugo

Ở thư mục repo, lấy đúng bản template và chạy script với Hugo 0.134.3. Lệnh dùng thư mục đầu ra mới để giữ bản build cũ.

```bash
git clone https://github.com/thienluhoan/fcj-workshop-template.git fcj-template
git -C fcj-template checkout c49d6013b9339beee033cfb09bf97e6690180511
python workshop/build-report.py --template fcj-template --output out/fcaj-review
```

Script tạo `manifest.txt` ghi các trang và tệp cần phục vụ. Tham số `--base-url` đổi địa chỉ khi xem local hoặc chuyển hosting. Ví dụ, dùng `http://127.0.0.1:5321/workshop/fcaj/` với đầu ra `out/preview/workshop/fcaj`, rồi chạy `python -m http.server 5321 --directory out/preview`. Trang tiếng Việt nằm ở `/workshop/fcaj/vi/index.html`.

### Chép mục Workshop vào site cá nhân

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

Đã có minh chứng cho **24/27 mục**. Có hai ảnh chụp dashboard, 19 hình trích đầu ra và ba hình đối chiếu từ hồ sơ lần chạy gốc. Bảng dùng `◐` cho ba mục đối chiếu để nhóm có thể duyệt cách dùng khi nộp. Các hình đã bỏ thông tin tài khoản và người nhận. [Dữ liệu CLI đã lọc](static/images/5-Workshop/checks-2026-12-17.json) · [Dữ liệu ba mục đối chiếu](static/images/5-Workshop/verification-alternatives-2026-12-17.json)

Ba mục đối chiếu dựa trên hồ sơ Gate A và số tài nguyên CloudFormation, kiểm kê đầy đủ cặp điểm–ngày trong S3, cùng lịch sử CloudWatch/SNS và xác nhận nhận email. Còn sơ đồ nhóm tự hoàn thiện và hai ảnh cleanup production. [Hồ sơ triển khai](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026)

Sơ đồ kỹ thuật trong 5.1 đồng bộ với [bản tích hợp ngày 21/12](https://github.com/thiujt/AWS-Project/commit/3dfdf47). Bản này do AI hỗ trợ dựng, chờ nhóm hoàn thiện theo Master Plan. [XML](static/images/5-Workshop/5.1-Workshop-overview/architecture-reference.xml)

| | File | Chụp gì | Khi nào |
|---|---|---|---|
| ☐ | `5.1-Workshop-overview/architecture.png` | Sơ đồ kiến trúc nhóm tự vẽ (xuất PNG từ draw.io) | Sau khi vẽ xong |
| ☑ | `5.2-Prerequisite/sts-identity.png` | Kết quả kiểm tra STS đã che số tài khoản | Đọc lại ngày 17/12 |
| ☑ | `5.2-Prerequisite/budget.png` | Mức Budget tháng $10 và hai ngưỡng thông báo $5/$10 từ AWS CLI | Đọc lại ngày 17/12 |
| ☑ | `5.2-Prerequisite/npm-test.png` | Trích đầu ra `npm test`, 51/51 đạt | Chạy lại ngày 17/12 |
| ☑ | `5.2-Prerequisite/local-dashboard.png` | Ảnh chụp dashboard local 34 điểm chạy `--live` | Chụp ngày 17/12 |
| ☑ | `5.3-Deploy-stack/sam-build.png` | Trích đầu ra `sam validate --lint` và `sam build` thành công | Chạy lại ngày 17/12 |
| ◐ | `5.3-Deploy-stack/changeset.png` | Hồ sơ Gate A ghi 26 thêm, 0 xóa, 0 thay thế. Đối chiếu với 26 tài nguyên trên stack | Hồ sơ ngày 14/12 và bản đọc ngày 17/12 |
| ☑ | `5.3-Deploy-stack/outputs.png` | Các đầu ra được chọn của stack từ AWS CLI | Đọc lại ngày 17/12 |
| ☑ | `5.3-Deploy-stack/cloudformation.png` | Stack `CREATE_COMPLETE` và số tài nguyên theo loại từ AWS CLI | Đọc lại ngày 17/12 |
| ☑ | `5.3-Deploy-stack/sns-confirm.png` | Số đăng ký SNS qua email đã xác nhận từ AWS CLI | Đọc lại ngày 17/12 |
| ☑ | `5.4-Publish-and-load-data/deploy-web.png` | Lịch sử CloudFront ghi lần làm mới cache đã hoàn tất | Lịch sử ngày 14/12 |
| ◐ | `5.4-Publish-and-load-data/backfill.png` | Kiểm kê gốc khớp 3.060 khóa S3, kèm mẫu khóa đọc lại | Hồ sơ ngày 14/12 và bản đọc ngày 17/12 |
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
| ◐ | `5.6-Monitoring-and-alarms/alarm-email.png` | Lịch sử `ALARM`/`OK`, hai action SNS và xác nhận từ người nhận | Hồ sơ T12, ngày 15/12 |
| ☑ | `5.7-Cost-and-security/pricing-calculator.png` | Trích file xuất Pricing Calculator của kịch bản năm điểm | Hồ sơ Phase 0 |
| ☑ | `5.7-Cost-and-security/billing.png` | Trích Cost Explorer 15–21/12 UTC | 23/12/2026 |
| ☐ | `5.8-Cleanup/cleanup.png` | Kết quả `node scripts/cleanup.mjs` | Cuối cùng |
| ☐ | `5.8-Cleanup/stack-deleted.png` | CloudFormation không còn stack `aqi-pipeline` | Cuối cùng |

## Chuẩn bị nghiệm thu Phase 7

- So với template đã triển khai, bản `e1a178d` chỉ sửa `HeartbeatAlarm` trong SAM. Mã Lambda giữ nguyên theo kết quả đối chiếu. Bản sửa dùng kỳ 15 phút, 9/9 kỳ và `FILL(age, 181)`. Bộ test cục bộ đạt 51/51, SAM lint đạt. Bản SAM của `e1a178d` trùng bản đã thử T11 trên AWS QA. [Bản sửa](https://github.com/thiujt/AWS-Project/commit/3ebe193912300cde8d42f543f8903fdb9b1d710a) · [Bằng chứng T11](https://github.com/thiujt/AWS-Project/blob/e1a178d2d755f798606dec188cbf218f45bab993/air-quality-pipeline/docs/phase-6-7-evidence/qa-t11-retest-2026-12-17.json)
- Bản xem trước CloudFormation có `HeartbeatAlarm` và một mục đánh giá động cho `OpsDashboard` vì dashboard tham chiếu ARN của alarm. Nội dung template của dashboard khớp trước và sau. Change set được duyệt lại với phạm vi này. CloudFormation báo `UPDATE_COMPLETE` lúc **23:13 ngày 17/12**. Lượt đầu sau cập nhật lúc **00:05 ngày 18/12** xử lý đủ 34 điểm, ghi 68 tệp và đưa snapshot mới lên CloudFront. Heartbeat `OK` ở rule `FILL(age, 181)` với 9/9 kỳ 15 phút. Các giờ trên đều theo giờ Việt Nam. [Bằng chứng production](static/images/5-Workshop/heartbeat-production-2026-12-17.json)
- Ngày 23/12, CloudFront khớp bản tích hợp, 34/34 điểm cập nhật. [Video](DEMO.md) · [Báo cáo nhóm](summary.md) · [Số liệu Billing](static/images/5-Workshop/billing-2026-12-23.json)
