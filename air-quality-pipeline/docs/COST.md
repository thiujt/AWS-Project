# Dự toán chi phí AWS — Sydney

Dự toán 30 ngày cho một stack `aqi-pipeline` tại Sydney (`ap-southeast-2`). Đã tải lại đơn giá công khai của AWS ngày 04/12/2026 và tính lại từ khối lượng bên dưới. **Tổng theo đơn giá là $6,20829/tháng, làm tròn thành $6,21**, trước credits, hạn mức miễn phí và thuế. CloudFront tính theo khu vực edge của người xem, với giả định bên dưới là nhóm giá châu Á. [Cách đọc bảng giá AWS](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/using-the-aws-price-list-bulk-api-fetching-price-list-files-manually.html)

| Dịch vụ | Khối lượng và đơn giá mỗi tháng | Chi phí dự kiến (USD) |
|---|---|---:|
| Lambda Arm64 | 750 invocations × 8 giây × 0,25 GB, $0,0000133334 mỗi GB-giây và $0,20 mỗi triệu requests. [Bảng giá Sydney](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AWSLambda/20261125205755/ap-southeast-2/index.json) | 0,0202 |
| EventBridge Scheduler | 750 invocations × $1,20/triệu trước hạn mức miễn phí. [Bảng giá Sydney](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AWSEvents/20261125150123/ap-southeast-2/index.json) | 0,0009 |
| S3 Standard | 0,05 GB-tháng × $0,025, 9.000 PUT/LIST × $0,0055/1.000 và 20.000 GET × $0,0044/10.000. Bao gồm dự phòng nhỏ cho SAM artifacts, backfill và kết quả Athena. [Bảng giá Sydney](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonS3/20261129213300/ap-southeast-2/index.json) | 0,0596 |
| Athena | 200 truy vấn × mức tính phí tối thiểu 10 MB, $5/TB. [Bảng giá Sydney](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonAthena/20261201160306/ap-southeast-2/index.json) · [Giá Athena](https://aws.amazon.com/athena/pricing/) | 0,0100 |
| CloudFront | 1 GB đến người xem châu Á × $0,12/GB và 20.000 HTTPS requests × $0,012/10.000. [Bảng giá CloudFront](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonCloudFront/20261019150500/index.json) | 0,1440 |
| CloudWatch | 7 custom metrics × $0,30, 8 alarm metrics × $0,10, 1 dashboard × $3, 0,1 GB log ingest × $0,67, 0,1 GB-tháng lưu log × $0,033 và 0,2 GB Logs Insights × $0,0067. [Bảng giá Sydney](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonCloudWatch/20261125150240/ap-southeast-2/index.json) · [Bảng giá dashboard toàn cầu](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonCloudWatch/20261125150240/index.json) | 5,9716 |
| SNS | 100 API requests × $0,50/triệu và 100 email × $2/100.000 trước hạn mức miễn phí. [Bảng giá Sydney](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonSNS/20261125150242/ap-southeast-2/index.json) | 0,0021 |
| **Tổng** | **Một stack, chưa tính lưu lượng vượt giả định** | **6,21** |

## Đối chiếu với template và đầu vào Calculator

| Dịch vụ | Cấu hình kiểm tra được | Đầu vào dự toán tháng |
|---|---|---|
| Lambda | `nodejs22.x`, Arm64, 256 MB, timeout 120 giây. | 750 lượt gọi và thời lượng giả định 8.000 ms/lượt. Tương ứng 1.500 GB-giây. |
| EventBridge Scheduler | `cron(5 * * * ? *)` chạy mỗi giờ. | 720 lượt theo lịch trong 30 ngày, dự trù thêm 30 lượt. |
| S3 | Hai bucket Standard. Mỗi lượt ghi tối đa 10 file `city/dt` và một `dashboard.json`. Kết quả Athena hết hạn sau 7 ngày. | 0,05 GB-tháng, 9.000 PUT/COPY/POST/LIST và 20.000 GET. Lịch chạy tạo tối đa 7.920 PUT, phần còn lại dành cho backfill, upload và truy vấn. |
| Athena và Glue | Một workgroup SQL on-demand, cutoff 10 MiB/truy vấn, một database và một bảng projection. | 200 truy vấn × mức tính phí tối thiểu 10 MB ≈ 2 GB. Glue chỉ dùng Data Catalog ở quy mô nhỏ, không có crawler hoặc ETL job. |
| CloudFront | Một distribution `PriceClass_200` với OAC. | 20.000 HTTPS requests và 1 GB truyền đến người xem tại edge châu Á. Dùng nhóm giá người xem cho CloudFront và Sydney cho dịch vụ regional. |
| CloudWatch | Một dashboard, tám standard alarms và bảy chuỗi custom metric từ EMF (năm `USAQI`, `CitiesFailed`, `DataAgeMinutes`). Log giữ 14 ngày. | 7 metrics, 8 standard alarm metrics, 1 dashboard, 0,1 GB ingest, 0,1 GB-tháng lưu trữ và 0,2 GB scan Logs Insights. |
| SNS | Một topic với đăng ký email. | 100 requests và 100 email. |

Các số về thời lượng, request, truy vấn và log là giả định tải trước triển khai. CloudWatch chiếm khoảng 96% dự toán gốc. Khi Athena liệt kê thêm các phân vùng S3, request LIST có giá riêng. Nếu tăng thêm 90.000 LIST và 90.000 GET so với kịch bản gốc, chi phí tăng khoảng **$0,53**, lên **$6,74/tháng**. Athena tính request S3 riêng với giá quét SQL. [Giá Athena](https://aws.amazon.com/athena/pricing/) · [Partition projection và S3 LIST](https://docs.aws.amazon.com/athena/latest/ug/performance-tuning-data-optimization-techniques.html)

Ở cả hai kịch bản trên, chi phí trước credits vượt ngưỡng báo sớm $5 và dưới Budget $10. Spend Limit $20 của project được theo dõi riêng. Đối chiếu với Billing sau khi stack được phê duyệt và đưa vào chạy.

## Kết quả AWS Pricing Calculator đã lưu

- **Workload estimate** `FCAJ-AQI-Pipeline-Sydney-Phase-0`. Mã định danh Workload estimate được lưu trong bản bằng chứng tại máy.
- **Trạng thái** `VALID`, toàn bộ 17 dòng sử dụng hợp lệ khi đọc lại từ AWS. Chế độ giá `BEFORE_DISCOUNTS`.
- **Region tính giá** `ap-southeast-2` cho các dịch vụ regional. CloudFront dùng nhóm giá edge châu Á và CloudWatch Dashboard dùng đơn giá toàn cầu, số lượng một dashboard. Điểm cuối API Calculator là `us-east-1` theo AWS. [AWS CLI Pricing Calculator](https://docs.aws.amazon.com/cli/latest/reference/bcm-pricing-calculator/)
- **Tổng Calculator** **$6,2053401/tháng**, so với **$6,2082901/tháng** trong phép tính theo đơn giá. Cả hai làm tròn thành **$6,21/tháng**.

| Dòng chênh lệch | Theo đơn giá (USD) | Calculator (USD) |
|---|---:|---:|
| EventBridge Scheduler | 0,00090 | 0,00000 |
| SNS | 0,00205 | 0,00000 |
| **Chênh lệch** | **0,00295** | |

Calculator áp dụng bậc giá $0 cho 750 lượt Scheduler và 100 lượt SNS cùng 100 email. Phép tính tham chiếu dùng đơn giá sau bậc $0 cho hai dịch vụ này. Các dòng còn lại khớp với phép tính tham chiếu, gồm $3 cho một CloudWatch Dashboard. Đây là Workload estimate miễn phí trong tài khoản. Không có Bill estimate. [Chi phí Workload estimate](https://docs.aws.amazon.com/cost-management/latest/userguide/pricing-calculator.html) · [Bằng chứng JSON từ AWS Calculator](phase-0-calculator.json)

Bản lưu trong tài khoản không có link chia sẻ công khai. Để xuất bản gốc từ AWS, mở **Billing and Cost Management → Pricing Calculator → Saved estimates**, chọn `FCAJ-AQI-Pipeline-Sydney-Phase-0`, rồi chọn **Export → JSON** hoặc **CSV**. Có thể chia sẻ bản xuất cục bộ đi kèm báo cáo. [Mở AWS Cost Management](https://console.aws.amazon.com/costmanagement/) · [Hướng dẫn xuất bản dự toán](https://docs.aws.amazon.com/cost-management/latest/userguide/pc-export-estimates.html)

## Kịch bản mở rộng 34 điểm đại diện

Dùng đơn giá và tải tham chiếu ở trên. Kết quả ngoại suy **khoảng $7,19 cho 30 ngày có một đợt backfill 90 ngày**, trước credits và thuế. Dự toán Calculator $6,21 thuộc cấu hình Phase 0 với năm điểm. [Phạm vi và bằng chứng 34 điểm](VIETNAM-COVERAGE.md)

| Giả định thay đổi so với Phase 0 | Chênh lệch USD |
|---|---:|
| S3 PUT theo lịch tăng từ 7.920 lên tối đa 49.680, cộng 2.610 PUT bổ sung khi backfill 90 ngày. S3 Standard tăng từ 0,05 lên 0,5 GB-tháng | 0,2553 |
| Lambda giữ 750 lượt và 256 MB, tăng thời lượng giả định từ 8 lên 30 giây/lượt | 0,0550 |
| CloudWatch giữ 7 custom metrics và 8 alarm metrics. Dự phòng thêm 0,1 GB log ingest và 0,1 GB-tháng lưu trữ | 0,0703 |
| CloudFront giữ 20.000 HTTPS requests, tăng từ 1 lên 6 GB truyền ra để tính cả snapshot khoảng 293 KB trước nén | 0,6000 |
| **Tổng tăng trên mốc $6,20829** | **0,9806** |

Kịch bản giữ số lượng truy vấn, GET/LIST dự phòng và Logs Insights theo mốc cũ. Mỗi 100.000 LIST tăng thêm khoảng $0,55. Khi được duyệt chạy AWS, đo thời lượng Lambda, log, dữ liệu truyền và LIST thực tế trong tuần đầu. Nếu mở 29 chuỗi `USAQI` riêng, riêng phần metric sẽ tăng thêm khoảng $8,70 trước khi tính alarm. [Giá CloudWatch](https://aws.amazon.com/cloudwatch/pricing/)

## Đối chiếu ngày 23/12/2026

AWS Cost Explorer ghi nhận **0,06514 USD** tiền sử dụng toàn tài khoản trước credits từ ngày 15 đến hết 21/12/2026 (UTC). Credits bù số tiền này, còn **0,00 USD** sau khi làm tròn đến cent. AWS đang đánh dấu cả bảy ngày là tạm tính. Tuần đo gồm bảy ngày UTC trọn vẹn sau ngày triển khai, lệch 9 giờ 55 phút so với tuần chạy đầu của Scheduler.

Dự toán 7,19 USD cho 30 ngày tương đương khoảng 1,68 USD nếu phân bổ đều cho 7 ngày. Dự toán dùng giá niêm yết cho một stack, gồm lần nạp lịch sử và tải giả định. Số đo gộp mọi dịch vụ và Region của tài khoản, bao gồm hoạt động QA trong kỳ và không tính ngày nạp ban đầu. Chưa đủ dữ liệu để phân bổ cho từng stack hay suy ra mức tiết kiệm. AWS Budgets ngày 23/12 ghi nhận 0,184 USD lũy kế tháng trước credits và thuế trên ngân sách 10 USD.

[Cost Explorer và Budget đã lọc](../../workshop/static/images/5-Workshop/billing-2026-12-23.json) · [Bảng từng ngày](../../workshop/static/images/5-Workshop/5.7-Cost-and-security/billing.png)
