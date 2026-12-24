---
title: "Workshop"
date: 2026-12-04
weight: 5
chapter: false
pre: " <b> 5. </b> "
---

## Pipeline dữ liệu chất lượng không khí Việt Nam trên AWS Serverless

Trên dashboard, người xem chọn một tỉnh hoặc thành phố để xem US AQI hiện tại và diễn biến theo giờ. Nhóm lấy dữ liệu Open-Meteo cho 34 điểm đại diện, lưu lịch sử trên S3 để truy vấn bằng Athena và đưa bản tổng hợp lên CloudFront. [Mở dashboard](https://d24mmvmp0on6hb.cloudfront.net/)

Nhóm triển khai stack tại Sydney (`ap-southeast-2`) ngày 14/12/2026. Trong đợt kiểm tra, Lambda thu đủ 34 điểm theo lịch, backfill 90 ngày tạo 3.060 phân vùng và bảy truy vấn Athena chạy thành công. Workshop ghi lại các lệnh đã dùng, cách kiểm tra từng bước và những lỗi nhóm gặp khi theo dõi hệ thống. [Hồ sơ triển khai](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026)

Các hình kết quả AWS CLI dùng trường đã lọc để che số tài khoản và thông tin người nhận. Hai ảnh dashboard được chụp trực tiếp. [Dữ liệu đối chiếu ngày 17/12](/images/5-Workshop/checks-2026-12-17.json)

#### Nội dung

1. [Tổng quan workshop](5.1-Workshop-overview/)
2. [Chuẩn bị](5.2-Prerequisite/)
3. [Triển khai hạ tầng bằng AWS SAM](5.3-Deploy-stack/)
4. [Đưa website lên và nạp dữ liệu](5.4-Publish-and-load-data/)
5. [Phân tích dữ liệu với Athena](5.5-Query-with-Athena/)
6. [Giám sát và cảnh báo](5.6-Monitoring-and-alarms/)
7. [Chi phí và bảo mật](5.7-Cost-and-security/)
8. [Dọn dẹp tài nguyên](5.8-Cleanup/)

#### Kết quả và giới hạn

Tuần đầu đạt 168/168 lượt theo lịch. Mỗi địa phương chỉ có một điểm mô hình CAMS, vì vậy không thể dùng một giá trị để mô tả chênh lệch giữa các khu dân cư. Bước phát triển tiếp theo là đối chiếu cùng giờ, cùng tọa độ với số liệu trạm quan trắc và đo sai lệch theo mùa.

[Video · 05:12](https://github.com/thiujt/AWS-Project/raw/refs/heads/docs/workshop-report-draft/workshop/demo.mp4) · [VI / EN](https://github.com/thiujt/AWS-Project/blob/docs/workshop-report-draft/workshop/DEMO.md)
