---
title : "Đưa website lên và nạp dữ liệu"
date : 2026-12-04
weight : 4
chapter : false
pre : " <b> 5.4. </b> "
---

#### 1. Upload website

```bash
node scripts/deploy-web.mjs
```

Script chỉ upload các file được phép (`index.html`, `about.html`, thư mục `assets/`) vào web bucket với đúng `Content-Type` và `Cache-Control`, rồi tạo **CloudFront invalidation** để người xem nhận bản mới. Dữ liệu `data/dashboard.json` do Lambda ghi nên script không đụng tới.

![Kết quả deploy-web](/images/5-Workshop/5.4-Publish-and-load-data/deploy-web.png)

#### 2. Nạp dữ liệu lịch sử (backfill)

```bash
node scripts/backfill.mjs
```

Script gọi Lambda ở chế độ `backfill` theo từng đợt 30 ngày và từng nhóm tối đa 8 điểm, mặc định lấy khoảng **90 ngày** gần nhất (kết thúc ở hôm kia, vì hôm qua và hôm nay do lịch chạy mỗi giờ phụ trách). Chạy lại nhiều lần vẫn an toàn: mỗi ngày được ghi đè trọn vẹn, không bị trùng dữ liệu. Với 34 điểm và 90 ngày, script gọi Lambda 15 lượt và tạo 3.060 phân vùng.

![Kết quả backfill](/images/5-Workshop/5.4-Publish-and-load-data/backfill.png)

#### 3. Chạy ngay một lần theo giờ

Lịch chạy đầu tiên là phút 05 của giờ kế tiếp. Để có dữ liệu ngay:

```bash
aws lambda invoke --function-name aqi-pipeline-ingest \
  --cli-binary-format raw-in-base64-out --payload '{"mode":"hourly"}' \
  --profile fcaj-workshop --region ap-southeast-2 out.json
cat out.json
```

Kết quả đúng có dạng `"citiesOk": 34, "citiesFailed": []`, kèm `"filesWritten": 68` (hôm qua và hôm nay của 34 điểm).

#### 4. Kiểm tra dữ liệu trên S3

Mở **S3 → data bucket → `raw/air_quality/`**: mỗi thành phố có một thư mục `city=...`, bên trong là các thư mục `dt=YYYY-MM-DD/` chứa `data.jsonl` (24 dòng, mỗi dòng một giờ).

![Dữ liệu thô trên S3](/images/5-Workshop/5.4-Publish-and-load-data/s3-raw.png)

Cả hai bucket đều **chặn truy cập công khai**. Thử mở trực tiếp URL S3 của một object sẽ nhận lỗi `AccessDenied`; người xem chỉ truy cập được qua CloudFront.

#### 5. Mở dashboard

Mở `WebsiteUrl` (dạng `https://dxxxxxxxxxxxx.cloudfront.net`). Dashboard hiển thị AQI hiện tại của điểm được chọn, bản đồ và bảng so sánh 34 tỉnh, thành, xu hướng theo giờ (24 giờ, 3 ngày hoặc toàn bộ 7 ngày) và giờ ô nhiễm cao điểm, có chuyển đổi tiếng Việt/tiếng Anh.

![Dashboard trên CloudFront](/images/5-Workshop/5.4-Publish-and-load-data/dashboard.png)

#### 6. Kiểm tra lịch chạy mỗi giờ

Mở **EventBridge → Scheduler → Schedules → `aqi-pipeline-hourly`**: biểu thức `cron(5 * * * ? *)`, múi giờ `Asia/Ho_Chi_Minh`, trạng thái **Enabled**. Sau vài giờ, dòng "Cập nhật lúc" trên dashboard sẽ tự đổi theo từng giờ.

![Lịch EventBridge Scheduler](/images/5-Workshop/5.4-Publish-and-load-data/scheduler.png)
