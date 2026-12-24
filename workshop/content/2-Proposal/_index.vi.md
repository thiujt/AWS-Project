---
title: "Đề xuất giải pháp"
weight: 2
pre: " <b>2. </b> "
---

## Bài toán và phạm vi

Người xem cần biết US AQI hiện tại và khung giờ bụi mịn thường tăng. Dự án cung cấp bảng tin theo giờ cho 34 tỉnh, thành, mỗi nơi dùng một điểm đại diện từ mô hình CAMS qua Open-Meteo.

## Kiến trúc

EventBridge Scheduler gọi Lambda vào phút 05 mỗi giờ. Lambda ghi JSON Lines vào bucket dữ liệu S3 riêng tư và xuất bản bản tổng hợp sang bucket web riêng. Glue và Athena dùng để truy vấn lịch sử. CloudFront phục vụ dashboard qua HTTPS. CloudWatch và SNS giám sát và gửi cảnh báo.

## Kế hoạch và tiêu chí nghiệm thu

| Giai đoạn | Kết quả cần đạt |
|---|---|
| Thiết kế | Kiểm chứng API nguồn, hợp đồng dữ liệu, quyền AWS và giả định chi phí. |
| Xây dựng và triển khai | Thu thập theo giờ, nạp 90 ngày lịch sử, chạy truy vấn Athena và đưa dashboard lên web. |
| Nghiệm thu và bàn giao | Kiểm thử luồng thật, đo vận hành và chi phí, ghi hướng dẫn khôi phục và cleanup, chuẩn bị demo. |

## Chi phí và rủi ro

Dự toán 30 ngày cho 34 điểm và một đợt nạp 90 ngày là **7,19 USD** trước credits và thuế. Budget tháng là **10 USD**. Một điểm mô hình có thể khác kết quả đo tại trạm gần người xem. Khi nguồn chậm hoặc lỗi, dashboard hiện tuổi dữ liệu và CloudWatch cảnh báo thiếu lần chạy. Hai bucket S3 đặt ở chế độ riêng tư, CloudFront dùng Origin Access Control cho bucket web.

[Master Plan v2.2](https://github.com/thiujt/AWS-Project/blob/docs/workshop-report-draft/AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md) · [Giả định chi phí và minh chứng](https://github.com/thiujt/AWS-Project/blob/docs/workshop-report-draft/air-quality-pipeline/docs/COST.md)
