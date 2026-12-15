# Nghiệm thu kỹ thuật Phase 6 và 7

## Phase 6 · Dashboard CloudFront

Ngày 15/12/2026, Chrome kiểm tra dashboard công khai ở desktop 1440 px và mobile 375 px với dữ liệu thật. Bộ chọn có đủ 34 tỉnh, thành. Đổi tỉnh, chọn điểm trên bản đồ bằng thao tác chạm, biểu đồ 24/72 giờ, so sánh, tìm kiếm, VI/EN và liên kết Phương pháp đều hoạt động. Không phát hiện tràn ngang hoặc lỗi JavaScript trong các lượt thử. Trang, CSS và dashboard JSON trả HTTP 200. Truy cập trực tiếp hai S3 bucket và đường dẫn raw qua CloudFront trả 403. [Dashboard công khai](https://d24mmvmp0on6hb.cloudfront.net/) · [Bằng chứng AWS](PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026)

| Lighthouse 12.8.2 · Mobile 375 × 812 | Kết quả |
|---|---:|
| Performance | 64/100 |
| Accessibility | 100/100 |
| Best Practices | 100/100 |
| SEO | 100/100 |
| LCP / TBT / CLS | 5,9 giây / 340 ms / 0,001 |

Lighthouse chạy trong môi trường mô phỏng mobile. Chỉ số AQI đầu trang là phần tử LCP. Audit ghi nhận 15 tệp font, khoảng 267 KB dữ liệu font và một tác vụ 375 ms liên quan đến Chart.js. Ảnh desktop, mobile và HTML/JSON Lighthouse nằm trong `air-quality-pipeline/tmp/phase-6-7/` của workspace chạy kiểm thử. [Lighthouse](https://developer.chrome.com/docs/lighthouse/overview/)

**Phase 6 · READY FOR ACCEPTANCE.** Đã có link HTTPS, kiểm thử với dữ liệu thật trên desktop/mobile, kiểm tra S3 trực tiếp và Lighthouse.

## Phase 7 · Bảo mật, kiểm thử và chi phí

Hai S3 bucket bật toàn bộ Block Public Access, SSE-S3 và từ chối kết nối không dùng TLS. CloudFront đang `Deployed`, OAC ký yêu cầu tới origin và chuyển HTTP sang HTTPS. Ba alarm vận hành đều có action SNS cho `ALARM` và `OK`. [Bằng chứng AWS](PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026)

`npm test` đạt 51/51 trên cây đã triển khai `62cbd958355ebf3fea25578ea48939746f7bf65d`.

| Ca | Kết quả đến 15/12/2026 | Bằng chứng |
|---|---|---|
| T01–T02 | PASS | Hai lượt Scheduler liên tiếp và hai lượt thủ công trong cùng một giờ. Khóa S3 ổn định, không trùng giờ. |
| T03 | PASS · AWS QA | Lúc 10:49 ngày 15/12, QA Lambda trả lỗi khi cả 34 điểm thất bại và giữ nguyên ETag dashboard. Lambda Errors chuyển `ALARM` và CloudWatch ghi action SNS thành công lúc 10:50:55. SNS ghi nhận hai notification QA được chuyển tiếp trong phút 10:50, khi cả Lambda Errors lẫn Cities Failed chuyển `ALARM`. Cấu hình nguồn QA đã khôi phục. |
| T04 | PASS · mô phỏng | Test ingest giữ 33 điểm, đánh dấu một điểm lỗi và phát `CitiesFailed=1`. Mobile đánh dấu Hà Nội cũ trên snapshot 34 điểm có thời gian xuất bản mới. |
| T05–T06 | PASS · unit | Phản hồi lệch hợp đồng giữ raw cũ. Lượt chạy AWS và test transform không có giờ tương lai. |
| T07–T08 | PASS | AWS có 3.060 khóa backfill. Unit test kiểm tra khoảng ngày đầu vào không hợp lệ. |
| T09–T10 | PASS | Athena trên AWS xác minh partition pruning, thư mục kết quả bắt buộc, SSE-S3 và cutoff 10 MiB. |
| T11 | IN PROGRESS | Heartbeat QA đã ở `OK` trước khi tạm dừng Scheduler QA lúc 10:49 ngày 15/12. Đang chờ đủ cửa sổ đánh giá để kiểm tra chuyển ALARM rồi phục hồi. |
| T12 | PASS · mô phỏng trên AWS | CloudWatch AQI Hà Nội chuyển `ALARM` rồi `OK`. Người nhận xác nhận cả hai email TEST. |
| T13 | PASS · AWS QA | Role Lambda QA trả HTTP 403 `AccessDenied` khi đọc khóa raw có thật, xóa một khóa thử chưa tồn tại và PUT có điều kiện vào `index.html`. ETag của index giữ nguyên. Artifact QA gốc đã được khôi phục. |
| T14–T16 | PASS | S3 trực tiếp và raw qua CloudFront trả 403. HTTP trả 301 sang HTTPS với security headers. |
| T17 | PASS · unit | Phân loại AQI kiểm tra các mức biên EPA và ánh xạ giao diện. |
| T18 | PASS · giao diện mô phỏng | Mobile hiện trạng thái cũ ở 121 phút. Nhấn **Xem thêm** mở diễn giải. Ở 119 phút, diễn giải ẩn. Việc tái hiện khi Scheduler dừng đi cùng T11. |
| T19 | PASS · trình duyệt | Thử JSON lỗi, snapshot rỗng và lỗi mạng qua phản hồi giả lập trong Chrome. Nút thử lại khôi phục trang. |
| T20 | PARTIAL | Mobile 375 px đạt trên dashboard chính và CloudFront của stack QA dựng mới. Trang QA đọc đủ dữ liệu thật 34 điểm. Còn kiểm chứng dọn sạch QA sau các ca lỗi. |

Stack `aqi-pipeline-qa` tại Sydney đã qua Gate A/B với change set `samcli-deploy1797306040`. Template và Lambda QA dùng namespace `AQIPipelineQA`, Glue database `aqi_qa_db` và bucket riêng. Subscription SNS của QA đã được xác nhận. Trong thời gian dừng lịch QA, CloudFront của stack chính đã cập nhật snapshot 11:05 với 34/34 điểm.

Mẫu CloudWatch từ 21:05 ngày 14/12 đến 10:05 ngày 15/12, giờ Việt Nam, có 14/14 lượt theo lịch. Mỗi lượt ghi 68 phân vùng, đủ 34 điểm và 0 điểm lỗi. Số chi phí tháng Budget trả lúc 10:30 ngày 15/12 là **$0,107**, trước credits theo thiết lập của Budget. Mốc đủ bảy ngày theo lịch tính từ lượt đầu là **21:05 ngày 21/12/2026**. [Dự toán và giới hạn chi phí](COST.md#kịch-bản-mở-rộng-34-điểm-đại-diện)

**Phase 7 · IN PROGRESS.** Còn bằng chứng từ stack QA và đối chiếu chi phí sau bảy ngày. [Master Plan §10–11](../../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md#10-roadmap--cổng-nghiệm-thu)
