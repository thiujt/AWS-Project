---
title : "Dọn dẹp tài nguyên"
date : 2026-12-04
weight : 8
chapter : false
pre : " <b> 5.8. </b> "
---

Thực hiện quy trình này sau khi đã lưu bằng chứng demo và cả nhóm đồng ý dọn stack. Bằng chứng dọn stack chính sẽ được bổ sung sau khi thực hiện.

#### Xoá toàn bộ tài nguyên

```bash
node scripts/cleanup.mjs --stack aqi-pipeline --profile fcaj-workshop --region ap-southeast-2
```

Script yêu cầu **gõ lại tên stack** để xác nhận, rồi thực hiện 4 bước:

1. Dừng Lambda (đặt reserved concurrency = 0) để không có lần chạy nào ghi thêm dữ liệu.
2. Làm rỗng cả hai S3 bucket (CloudFormation không xoá được bucket còn dữ liệu).
3. Xoá stack `aqi-pipeline` và chờ hoàn tất. CloudFront mất khoảng **5–15 phút**.
4. Kiểm tra lại rằng stack đã bị xoá.

<!-- ![Kết quả cleanup](/images/5-Workshop/5.8-Cleanup/cleanup.png) -->

#### Kiểm tra lại trên Console

+ **CloudFormation:** không còn stack `aqi-pipeline` (xem trong bộ lọc **Deleted**).
+ **S3:** không còn hai bucket của stack.
+ **CloudFront:** không còn distribution của workshop.
+ **CloudWatch:** không còn alarm `aqi-pipeline-*` và dashboard `aqi-pipeline-ops`.
+ **SAM artifacts:** kiểm tra `aws-sam-cli-managed-default` và bucket artifact có đang dùng chung không trước khi đề nghị dọn chúng riêng.

<!-- ![Stack đã xoá](/images/5-Workshop/5.8-Cleanup/stack-deleted.png) -->

#### Sau 24–48 giờ

Đối chiếu **Billing → Bills** sau 24–48 giờ và lưu kết quả. Giữ Budget `fcaj-workshop-monthly` và Spend Limit của tài khoản theo cấu hình dự án. [Checklist cleanup](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md#4-rollback-và-cleanup-khi-có-phê-duyệt)

#### Lần dọn thử nghiệm

Ngày 15/12, CloudFormation đã xóa 26 tài nguyên QA. Hai bucket và các alarm QA đều đã được dọn. Stack chính vẫn phục vụ demo. Giữ nguyên Budget và Spend Limit.

![QA DELETE_COMPLETE](/images/5-Workshop/cleanup-qa.png)
