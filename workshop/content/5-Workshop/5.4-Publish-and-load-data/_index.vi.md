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

Script đưa `index.html`, `about.html` và thư mục `assets/` lên web bucket rồi yêu cầu CloudFront làm mới bộ nhớ đệm. Lambda cập nhật `data/dashboard.json` theo lịch. Lịch sử CloudFront ghi nhận lần làm mới cache ngày 14/12/2026 đã hoàn tất.

![Lần làm mới cache đã hoàn tất trong lịch sử CloudFront](/images/5-Workshop/5.4-Publish-and-load-data/deploy-web.png)

#### 2. Nạp dữ liệu lịch sử (backfill)

```bash
node scripts/backfill.mjs
```

Script gọi Lambda ở chế độ `backfill` theo từng đợt 30 ngày và từng nhóm tối đa 8 điểm, mặc định lấy khoảng **90 ngày** gần nhất (kết thúc ở hôm kia, vì hôm qua và hôm nay do lịch chạy mỗi giờ phụ trách). Chạy lại nhiều lần vẫn an toàn: mỗi ngày được ghi đè trọn vẹn, không bị trùng dữ liệu. Với 34 điểm và 90 ngày, script gọi Lambda 15 lượt và tạo 3.060 phân vùng.

Hình dưới trích kết quả kiểm kê của lần nạp gốc, kèm mẫu khóa còn đọc được trong S3. Nhóm kiểm đủ từng cặp mã điểm và ngày, từ 14/09 đến 12/12/2026.

![Bằng chứng backfill từ kiểm kê S3](/images/5-Workshop/5.4-Publish-and-load-data/backfill.png)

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

Mở **S3 → data bucket → `raw/air_quality/`**. Mỗi `city=.../dt=YYYY-MM-DD/` chứa một tệp `data.jsonl`, mỗi dòng ứng với một giờ. Một ngày lịch sử đầy đủ có 24 dòng. Trong lần kiểm tra trên AWS, nhóm đếm được **3.060 khóa** cho 34 điểm từ 14/09 đến 12/12/2026. [Kết quả kiểm kê S3](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026)

![Mẫu sáu khóa S3 theo ngày của Hà Nội](/images/5-Workshop/5.4-Publish-and-load-data/s3-raw.png)

Cả hai bucket đều **chặn truy cập công khai**. Thử mở trực tiếp URL S3 của một object sẽ nhận lỗi `AccessDenied`; người xem chỉ truy cập được qua CloudFront.

#### 5. Mở dashboard

Mở `WebsiteUrl` (dạng `https://dxxxxxxxxxxxx.cloudfront.net`). Dashboard hiển thị AQI hiện tại của điểm được chọn, bản đồ và bảng so sánh 34 tỉnh, thành, xu hướng theo giờ (24 giờ, 3 ngày hoặc toàn bộ 7 ngày) và giờ ô nhiễm cao điểm, có chuyển đổi tiếng Việt/tiếng Anh.

Ngày 15/12/2026, nhóm kiểm tra dashboard ở 1.440 px và 375 px. Cả hai có đủ 34 điểm và chọn được địa phương để xem xu hướng. Truy cập trực tiếp vào hai S3 bucket trả `403`. [Dashboard chạy trên CloudFront](https://d24mmvmp0on6hb.cloudfront.net/) · [Kết quả kiểm tra desktop và mobile](https://github.com/thiujt/AWS-Project/blob/78f9ad33ec5faa0a18e9be41a037be910e935b5c/air-quality-pipeline/docs/PHASE-6-7-CHECKLIST.md#phase-6--dashboard-cloudfront)

![Dashboard CloudFront 34 điểm chụp ngày 15/12/2026](/images/5-Workshop/5.4-Publish-and-load-data/dashboard.png)

#### 6. Kiểm tra lịch chạy mỗi giờ

Mở **EventBridge → Scheduler → Schedules → `aqi-pipeline-hourly`**: biểu thức `cron(5 * * * ? *)`, múi giờ `Asia/Ho_Chi_Minh`, trạng thái **Enabled**. Sau vài giờ, dòng "Cập nhật lúc" trên dashboard sẽ tự đổi theo từng giờ.

![Trạng thái và biểu thức lịch từ AWS CLI](/images/5-Workshop/5.4-Publish-and-load-data/scheduler.png)

Ngày 23/12, nhóm đối chiếu hai trang HTML và bảy tệp JS/CSS trên CloudFront với commit `3dfdf47`. Cả chín tệp đều khớp sau khi chuẩn hóa xuống dòng và có cache 60 giây. Bản dữ liệu lúc 22:05 có đủ 34 điểm, không có điểm cũ. [CloudFront · JSON](/images/5-Workshop/ui-proof-2026-12-23.json)
#### Kiểm tra giao diện sau tối ưu

Nhánh `main` ngày 24/12 đã có bản tối ưu giao diện và trang **Về dữ liệu**. Dashboard tải dữ liệu AQI trước, tải biểu đồ khi người xem cuộn tới hoặc chọn mục Xu hướng. Trang Về dữ liệu giải thích giới hạn của CAMS và dẫn đến kiến trúc trong Workshop.

Trong ba lượt đo Lighthouse mobile trên cùng môi trường thử nghiệm, dung lượng tải ban đầu giảm từ khoảng **432 KB xuống 163 KB**. Thời gian hiển thị nội dung lớn nhất giảm từ **3,98 giây xuống 1,99 giây** theo trung vị từng bản. Một lượt sau tối ưu chỉ đạt 77 điểm, so với 98 điểm ở hai lượt còn lại. Bảng số liệu gốc ghi riêng phép đo local và kiểm tra chức năng trên CloudFront. [Báo cáo UI và số đo](https://github.com/thiujt/AWS-Project/blob/dc65bc7/air-quality-pipeline/docs/UI-SKY-REVIEW.md)
