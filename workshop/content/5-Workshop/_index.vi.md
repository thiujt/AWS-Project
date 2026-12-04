---
title: "Workshop"
date: 2026-12-04
weight: 5
chapter: false
pre: " <b> 5. </b> "
---

# Pipeline dữ liệu chất lượng không khí Việt Nam trên AWS Serverless

#### Tổng quan

Workshop này xây dựng một **pipeline dữ liệu serverless** thu thập chất lượng không khí theo giờ của 5 thành phố Việt Nam (TP. Hồ Chí Minh, Hà Nội, Đà Nẵng, Cần Thơ, Hải Phòng), lưu vào **data lake trên Amazon S3**, phân tích bằng **Amazon Athena** và hiển thị trên một **dashboard công khai qua Amazon CloudFront**. Toàn bộ hệ thống được giám sát bằng **Amazon CloudWatch** và gửi cảnh báo qua **Amazon SNS**.

Hệ thống không dùng máy chủ (không EC2): mọi thành phần đều là dịch vụ managed, chi phí theo mức sử dụng, và toàn bộ hạ tầng được mô tả bằng **AWS SAM** (Infrastructure as Code) nên có thể tạo lại hoặc xoá sạch bằng vài lệnh.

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
