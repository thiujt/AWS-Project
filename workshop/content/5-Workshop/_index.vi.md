---
title: "Workshop"
date: 2026-12-04
weight: 5
chapter: false
pre: " <b> 5. </b> "
---

# Pipeline dữ liệu chất lượng không khí Việt Nam trên AWS Serverless

#### Tổng quan

Workshop này xây dựng một **pipeline dữ liệu serverless** thu thập chất lượng không khí theo giờ tại 34 điểm đại diện cho 34 tỉnh, thành của Việt Nam, lưu vào **data lake trên Amazon S3**, phân tích bằng **Amazon Athena** và hiển thị trên một **dashboard công khai qua Amazon CloudFront**. Toàn bộ hệ thống được giám sát bằng **Amazon CloudWatch** và gửi cảnh báo qua **Amazon SNS**.

Hạ tầng được khai báo bằng **AWS SAM** để nhóm có thể dựng lại cùng cấu hình tại Sydney (`ap-southeast-2`). Qua [dashboard của dự án](https://d24mmvmp0on6hb.cloudfront.net/), bạn có thể chọn một điểm trên bản đồ và đối chiếu AQI mới nhất với diễn biến theo giờ.

Trong lần triển khai của nhóm ngày 14/12/2026, Lambda ghi dữ liệu cho đủ 34 điểm theo lịch, đợt backfill 90 ngày tạo đủ 3.060 phân vùng và bảy truy vấn Athena chạy thành công. Các mục bên dưới ghi lại cách thực hiện và kết quả đã xác minh. [Hồ sơ triển khai](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026)

Sau workshop, bạn sẽ biết cách:

+ Lập lịch một hàm **AWS Lambda** bằng **Amazon EventBridge Scheduler**.
+ Thiết kế **data lake** phân vùng theo thành phố và ngày, truy vấn bằng **Athena** với **partition projection** của **AWS Glue Data Catalog**.
+ Phục vụ website tĩnh từ **S3 private** qua **CloudFront Origin Access Control (OAC)**.
+ Ghi metric bằng **CloudWatch Embedded Metric Format (EMF)**, tạo **alarm** và nhận email qua **SNS**.
+ Áp dụng **least privilege**, mã hoá và chặn truy cập công khai cho S3.
+ Ước tính và kiểm soát chi phí, sau đó **dọn dẹp** toàn bộ tài nguyên.

#### Nội dung

1. [Tổng quan workshop](5.1-Workshop-overview/)
2. [Chuẩn bị](5.2-Prerequisite/)
3. [Triển khai hạ tầng bằng AWS SAM](5.3-Deploy-stack/)
4. [Đưa website lên và nạp dữ liệu](5.4-Publish-and-load-data/)
5. [Phân tích dữ liệu với Athena](5.5-Query-with-Athena/)
6. [Giám sát và cảnh báo](5.6-Monitoring-and-alarms/)
7. [Chi phí và bảo mật](5.7-Cost-and-security/)
8. [Dọn dẹp tài nguyên](5.8-Cleanup/)
