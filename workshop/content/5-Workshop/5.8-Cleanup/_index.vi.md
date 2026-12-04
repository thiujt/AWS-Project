---
title : "Dọn dẹp tài nguyên"
date : 2026-12-04
weight : 8
chapter : false
pre : " <b> 5.8. </b> "
---

Chúc mừng bạn đã hoàn thành workshop! Bạn đã xây dựng một pipeline dữ liệu serverless hoàn chỉnh: thu thập tự động mỗi giờ, data lake trên S3, phân tích bằng Athena, dashboard công khai qua CloudFront và cảnh báo qua CloudWatch + SNS.

#### Xoá toàn bộ tài nguyên

```bash
node scripts/cleanup.mjs
```

Script yêu cầu **gõ lại tên stack** để xác nhận, rồi thực hiện 4 bước:

1. Dừng Lambda (đặt reserved concurrency = 0) để không có lần chạy nào ghi thêm dữ liệu.
2. Làm rỗng cả hai S3 bucket (CloudFormation không xoá được bucket còn dữ liệu).
3. Xoá stack `aqi-pipeline` và chờ hoàn tất. CloudFront mất khoảng **5–15 phút**.
4. Kiểm tra lại rằng stack đã bị xoá.

![Kết quả cleanup](/images/5-Workshop/5.8-Cleanup/cleanup.png)

#### Kiểm tra lại trên Console

+ **CloudFormation:** không còn stack `aqi-pipeline` (xem trong bộ lọc **Deleted**).
+ **S3:** không còn hai bucket của stack.
+ **CloudFront:** không còn distribution của workshop.
+ **CloudWatch:** không còn alarm `aqi-pipeline-*` và dashboard `aqi-pipeline-ops`.
+ **SAM artifacts:** nếu không dùng SAM nữa, xoá stack `aws-sam-cli-managed-default` (và bucket artifacts của nó) do `sam deploy` tạo ra.

![Stack đã xoá](/images/5-Workshop/5.8-Cleanup/stack-deleted.png)

#### Sau 24–48 giờ

Mở **Billing → Bills** để chắc chắn không còn chi phí phát sinh. Nếu không dùng nữa, xoá AWS Budget `fcaj-workshop-monthly`.
