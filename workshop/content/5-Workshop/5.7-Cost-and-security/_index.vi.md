---
title : "Chi phí và bảo mật"
date : 2026-12-04
weight : 7
chapter : false
pre : " <b> 5.7. </b> "
---

#### Ước tính chi phí

Ước tính bằng **AWS Pricing Calculator** cho 30 ngày chạy một stack tại Sydney, trước credits, hạn mức miễn phí và thuế: **khoảng $6,21/tháng**. Bảng dưới là dự toán ban đầu với 5 điểm.

| Dịch vụ | Giả định chính | USD/tháng |
|---|---|---:|
| Lambda (Arm64, 256 MB) | 750 lượt × 8 giây | 0,02 |
| EventBridge Scheduler | 750 lượt | 0,00 |
| S3 Standard | 0,05 GB, 9.000 PUT/LIST, 20.000 GET | 0,06 |
| Athena | 200 truy vấn × 10 MB tối thiểu | 0,01 |
| CloudFront | 1 GB, 20.000 request HTTPS | 0,14 |
| CloudWatch | 7 custom metric, 8 alarm, 1 dashboard, logs | 5,97 |
| SNS | 100 email | 0,00 |
| **Tổng** | | **≈ 6,21** |

![Kết quả xuất Pricing Calculator của Phase 0](/images/5-Workshop/5.7-Cost-and-security/pricing-calculator.png)

**Nhận xét:** khoảng 96% chi phí đến từ CloudWatch, chủ yếu là **dashboard ($3/tháng)** và custom metric. Phần xử lý dữ liệu (Lambda, S3, Athena) chưa tới $0,10/tháng. Nếu cần giảm chi phí, có thể bỏ CloudWatch dashboard và chỉ giữ các alarm quan trọng.

**Khi mở rộng lên 34 điểm**, nhóm ước tính **khoảng $7,19** cho 30 ngày có một lần backfill 90 ngày. Phần tăng thêm đến từ CloudFront (file dữ liệu lớn hơn, +$0,60), S3 PUT (+$0,26), log CloudWatch (+$0,07) và thời gian chạy Lambda (+$0,06). Số custom metric và alarm giữ nguyên vì chỉ 5 thành phố lớn có metric `USAQI` riêng.

#### Đo chi phí trong bảy ngày

AWS Cost Explorer ghi nhận **0,06514 USD** tiền sử dụng toàn tài khoản trước credits từ ngày 15 đến hết 21/12/2026 (UTC). Credits bù số tiền này, còn **0,00 USD** sau khi làm tròn đến cent. AWS đang đánh dấu cả bảy ngày là tạm tính. Tuần đo gồm bảy ngày UTC trọn vẹn sau ngày triển khai, lệch 9 giờ 55 phút so với tuần chạy đầu của Scheduler.

Dự toán 7,19 USD cho 30 ngày tương đương khoảng 1,68 USD nếu phân bổ đều cho 7 ngày. Dự toán dùng giá niêm yết cho một stack, gồm lần nạp lịch sử và tải giả định. Số đo gộp mọi dịch vụ và Region của tài khoản, bao gồm hoạt động QA trong kỳ và không tính ngày nạp ban đầu. Chưa đủ dữ liệu để phân bổ cho từng stack hay suy ra mức tiết kiệm. AWS Budgets ngày 23/12 ghi nhận 0,184 USD lũy kế tháng trước credits và thuế trên ngân sách 10 USD.

[Cost Explorer · JSON](/images/5-Workshop/billing-2026-12-23.json)

![AWS Cost Explorer · 15–21 Dec 2026 · USD](/images/5-Workshop/5.7-Cost-and-security/billing.png)


#### Bảo mật

| Nguyên tắc | Cách áp dụng |
|---|---|
| Least privilege | Role của Lambda chỉ được ghi log vào log group của chính nó, ghi vào `raw/air_quality/*` và đọc/ghi đúng một file `data/dashboard.json`. Role của Scheduler chỉ được gọi đúng hàm Lambda này. |
| Không hard-code thông tin xác thực | Lambda dùng IAM role; CLI dùng profile với thông tin xác thực ngắn hạn. Không có key nào trong mã nguồn hay trong repo. |
| S3 private | Bật **Block Public Access**, mã hoá **SSE-S3**, `BucketOwnerEnforced`, và bucket policy **từ chối mọi request không dùng TLS**. |
| Website qua CloudFront | Chỉ CloudFront (qua **OAC**, ký mọi request) mới đọc được web bucket. Chỉ phục vụ HTTPS. |
| Security headers | CloudFront gắn **Content-Security-Policy** chặt (`default-src 'self'`), HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`. Website không tải script, font hay dữ liệu từ bên ngoài. |
| Giới hạn chi phí | AWS Budget có cảnh báo, Athena workgroup giới hạn 10 MiB mỗi truy vấn, log giữ 14 ngày, kết quả Athena tự xoá sau 7 ngày. |

#### Đối chiếu AWS Well-Architected

| Trụ cột | Trong workshop |
|---|---|
| Operational Excellence | Toàn bộ hạ tầng là code (SAM), có dashboard vận hành và alarm; script triển khai, nạp dữ liệu và dọn dẹp tự động. |
| Security | Như bảng trên: IAM quyền tối thiểu, bucket private, mã hoá, TLS, CSP. |
| Reliability | Gọi API có timeout và thử lại; một thành phố lỗi không làm hỏng cả lần chạy; ghi lại cả ngày nên tự sửa dữ liệu thiếu; alarm `heartbeat` phát hiện pipeline ngừng. |
| Performance Efficiency | Lambda Arm64; 34 điểm gọi song song theo nhóm 8; website tĩnh có cache tại edge; Athena chỉ đọc đúng phân vùng. |
| Cost Optimization | Serverless trả theo mức dùng, không có máy chủ chạy 24/7; giới hạn quét Athena; vòng đời cho log và kết quả truy vấn. |
| Sustainability | Lambda chạy theo lịch, website phục vụ từ bộ nhớ đệm CloudFront và Athena chỉ đọc các phân vùng cần thiết. |
