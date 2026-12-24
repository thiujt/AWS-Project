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

Lighthouse chạy trong môi trường mô phỏng mobile. Chỉ số AQI đầu trang là phần tử LCP. Audit ghi nhận 15 tệp font, khoảng 267 KB dữ liệu font và một tác vụ 375 ms liên quan đến Chart.js. [Ảnh desktop 1440 px](phase-6-7-evidence/desktop-1440.png) · [Ảnh mobile 375 px](phase-6-7-evidence/mobile-375.png) · [Báo cáo Lighthouse HTML](phase-6-7-evidence/lighthouse-mobile.html) · [Dữ liệu Lighthouse JSON](phase-6-7-evidence/lighthouse-mobile.json)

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
| T07–T08 | PASS | AWS có 3.060 khóa backfill. Lambda QA ghi ba log `backfill_rejected` cho khoảng ngày đảo ngược, ngày nằm ngoài cửa sổ backfill và khoảng 132 ngày vượt giới hạn 92 ngày. |
| T09–T10 | PASS | Athena trên AWS xác minh partition pruning, thư mục kết quả bắt buộc, SSE-S3 và cutoff 10 MiB. |
| T11 | FAIL · mốc hai giờ | Sau khi dừng lịch QA lúc 10:49:26, Heartbeat mới chuyển `ALARM` lúc 14:50:34 ngày 15/12, sau khoảng 4 giờ 1 phút. Scheduler được bật lại lúc 14:51:57. Lượt theo lịch 15:05 ghi đủ 34 điểm và 68 phân vùng. Heartbeat về `OK` lúc 15:06:34. SNS báo đã chuyển tiếp một notification trong phút của mỗi action. |
| T12 | PASS · mô phỏng trên AWS | CloudWatch AQI Hà Nội chuyển `ALARM` rồi `OK`. Người nhận xác nhận cả hai email TEST. |
| T13 | PASS · AWS QA | Role Lambda QA trả HTTP 403 `AccessDenied` khi đọc khóa raw có thật, xóa một khóa thử chưa tồn tại và PUT có điều kiện vào `index.html`. ETag của index giữ nguyên. Artifact QA gốc đã được khôi phục. |
| T14–T16 | PASS | S3 trực tiếp và raw qua CloudFront trả 403. HTTP trả 301 sang HTTPS với security headers. |
| T17 | PASS · unit | Phân loại AQI kiểm tra các mức biên EPA và ánh xạ giao diện. |
| T18 | PASS · AWS QA và mô phỏng | Mobile trên CloudFront hiện đúng trạng thái cũ khi snapshot QA thật 10:47 đã cũ 200 phút. Nhấn **Xem thêm** mở diễn giải. Sau lượt Scheduler 15:05, trang xác nhận dữ liệu mới của đủ 34 điểm. Ca mô phỏng bổ sung xác minh diễn giải hiện ở 121 phút và ẩn ở 119 phút. |
| T19 | PASS · trình duyệt | Thử JSON lỗi, snapshot rỗng và lỗi mạng qua phản hồi giả lập trong Chrome. Nút thử lại khôi phục trang. |
| T20 | PASS | Mobile 375 px đạt trên dashboard chính và CloudFront của stack QA dựng mới. Trang QA đọc đủ dữ liệu thật 34 điểm. CloudFormation báo QA `DELETE_COMPLETE` lúc 15:13 ngày 15/12. |

Stack `aqi-pipeline-qa` tại Sydney đã qua Gate A/B với change set `samcli-deploy1797306040`. Template và Lambda QA dùng namespace `AQIPipelineQA`, Glue database `aqi_qa_db` và bucket riêng. Subscription SNS của QA đã được xác nhận. Trong thời gian dừng lịch QA, CloudFront của stack chính đã cập nhật snapshot 11:05 với 34/34 điểm.

Sau khi kiểm chứng lượt 15:05 và Heartbeat `OK`, quy trình dọn QA đã kiểm đếm 26 tài nguyên CloudFormation ở `DELETE_COMPLETE`. Cả hai bucket và tám alarm QA đã được xóa. Hai phiên bản artifact QA cũng đã được gỡ khỏi bucket staging dùng chung. Scheduler của stack chính ở `ENABLED` sau cleanup.

Bằng chứng của cửa sổ kiểm thử QA gồm ảnh trạng thái dữ liệu cũ và mới trên mobile, log Heartbeat và kết quả xác minh cleanup. [Ảnh dữ liệu cũ](phase-6-7-evidence/qa-mobile-stale.png) · [Ảnh sau khôi phục](phase-6-7-evidence/qa-mobile-recovered.png) · [Heartbeat ALARM](phase-6-7-evidence/qa-heartbeat-outage.json) · [Lượt chạy và Heartbeat OK](phase-6-7-evidence/qa-after-recovery-evidence.json) · [Xác minh cleanup](phase-6-7-evidence/qa-cleanup-verified.json)

CloudWatch có thể lấy thêm các điểm cũ ngoài hai kỳ đánh giá trước khi áp dụng `TreatMissingData`. Truy vấn Metric Math chỉ đọc trên QA trả `DataAgeMinutes=50` ở kỳ 10:00 và `FILL(age,181)=181` ở các kỳ thiếu 11:00–13:00. Kết quả này xác minh dữ liệu thiếu và cách expression xử lý khoảng trống. Kiểm thử thời gian chuyển trạng thái của alarm cần bằng chứng riêng. [Xử lý dữ liệu thiếu](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/alarms-and-missing-data.html) · [Metric Math FILL](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/using-metric-math.html)

Mẫu CloudWatch từ 21:05 ngày 14/12 đến 15:05 ngày 15/12, giờ Việt Nam, có 19/19 lượt theo lịch trên stack chính. Mỗi lượt ghi 68 phân vùng, đủ 34 điểm và 0 điểm lỗi. Chi phí tháng của tài khoản do AWS Budget trả sau lượt 14:05 là **$0,107**, trước credits theo thiết lập của Budget. Mốc đủ bảy ngày theo lịch tính từ lượt đầu là **21:05 ngày 21/12/2026**. [Dự toán và giới hạn chi phí](COST.md#kịch-bản-mở-rộng-34-điểm-đại-diện)

### Bản sửa Heartbeat T11 (16/12/2026, chưa deploy lên production)

Bằng chứng QA khớp với tài liệu AWS: khi thiếu điểm dữ liệu, CloudWatch lấy thêm điểm cũ ngoài hai kỳ đánh giá và chỉ áp dụng `TreatMissingData` khi không còn đủ điểm thật. `HeartbeatAlarm` trong [template](../template.yaml) đã đổi sang metric math `FILL(age, 181)`, kỳ 15 phút, 9/9 kỳ, ngưỡng giữ nguyên `> 180`.

| Tình huống | Kỳ vọng |
|---|---|
| Chạy bình thường, hoặc lỡ đúng một lượt | Giữ `OK` (khoảng trống tối đa khoảng 2 giờ, ngắn hơn 2 giờ 15 phút) |
| Lỡ hai lượt liên tiếp | `ALARM` khoảng 2 giờ 15 phút sau lượt chạy cuối, cộng độ trễ đánh giá của CloudWatch |
| Có lượt chạy mới thành công | Về `OK` ở lần đánh giá kế tiếp |

Bản sửa đạt `sam validate --lint`. Phép thử lại trên alarm QA ngày 17/12 đã đạt, xem mục kế tiếp.

### Sửa giao diện kèm theo (16/12/2026, chưa deploy)

- Back/Forward của trình duyệt khôi phục đúng tỉnh trong `?location=`.
- Mở tỉnh từ bảng so sánh cuộn về đầu khối tổng quan, tiêu đề không bị thanh điều hướng che.
- `deploy-web.mjs` đặt thời gian lưu cache của CSS và JS bằng HTML (60 giây), để người xem cũ không gặp HTML mới chạy cùng JS cũ.

Kiểm tra tại máy: 51/51 test đạt, thao tác chọn tỉnh, Back và Forward đạt trong Chrome 1280 px, không có lỗi JavaScript.

### Kiểm thử lại Heartbeat T11 ngày 17/12/2026

**PASS trên alarm QA tại Sydney.** Alarm tạm dùng cấu hình của commit `3ebe193` trên `integration/phase-7` với `FILL(age, 181)`, kỳ 15 phút, 9/9 kỳ và ngưỡng `> 180`. Kết quả đạt mốc khoảng 2 giờ 15 phút trong bản Master Plan của nhánh tích hợp. `npm test` đạt 51/51, SAM lint và build đều đạt trên cùng commit. [Mã nguồn và Master Plan đã kiểm tra](https://github.com/thiujt/AWS-Project/tree/3ebe193912300cde8d42f543f8903fdb9b1d710a) · [Kết quả CloudWatch JSON](phase-6-7-evidence/qa-t11-retest-2026-12-17.json)

| Sự kiện | Giờ Việt Nam ngày 17/12 |
| --- | --- |
| Gửi điểm Heartbeat đầu tiên | 01:24:54 |
| Alarm về `OK` lần đầu | 01:26:11 |
| Alarm chuyển sang `ALARM` | 03:40:11, sau 2 giờ 15 phút 17 giây |
| Gửi điểm Heartbeat phục hồi | 03:40:46 |
| Alarm về `OK` | 03:41:11, khoảng 26 giây sau điểm phục hồi |
| Xóa alarm và xác minh trên AWS | 03:41:48, API trả về 0 alarm cùng tên |

Phép thử dùng metric riêng và tắt action gửi SNS trên alarm tạm. Việc nhận email đã được xác nhận ở T12. Kiểm tra chỉ đọc sau phép thử cho thấy alarm production `OK` và vẫn dùng `DataAgeMinutes` mỗi giờ với 2/2 kỳ. Kết quả T11 trên alarm QA xác minh bản sửa trước khi áp dụng lên production.

Đến 01:05 ngày 17/12, log production có **53/53 lượt theo lịch**, mỗi lượt ghi đủ 34 điểm. AWS Budget ghi nhận **$0,12 lũy kế tháng trước credits** ở lần kiểm tra đó. Mốc đối chiếu Billing sau bảy ngày chạy liên tục là **21:05 ngày 21/12/2026**, giờ Việt Nam.

### Triển khai bản sửa Heartbeat ngày 17/12/2026

Change set dùng bản `e1a178d` và gói Lambda đang chạy. Bản xem trước hiển thị `HeartbeatAlarm` được cập nhật và `OpsDashboard` được đánh giá lại vì tham chiếu ARN của alarm. Nội dung template của dashboard giống nhau trước và sau. Cả hai mục có `Replacement=False` và phạm vi đã được duyệt trước khi thực thi. [Commit tích hợp](https://github.com/thiujt/AWS-Project/commit/e1a178d2d755f798606dec188cbf218f45bab993)

Lúc **23:13:20 ngày 17/12** (giờ Việt Nam), CloudFormation báo `UPDATE_COMPLETE` và ghi sự kiện hoàn tất cho `HeartbeatAlarm`. AWS đọc lại được cấu hình `FILL(age, 181)`, kỳ 15 phút, 9/9 kỳ, trạng thái `OK` và cả hai SNS action. Scheduler vẫn `ENABLED`. [Bằng chứng production](phase-6-7-evidence/heartbeat-production-2026-12-17.json)

CloudWatch có **76/76 lượt theo lịch** từ **21:05 ngày 14/12** đến **00:05 ngày 18/12**, giờ Việt Nam. Mỗi lượt xử lý đủ 34 điểm, ghi 68 tệp và không có điểm lỗi. Lượt `00:05` là lượt đầu sau thay đổi. CloudFront trả snapshot lúc `00:05:44` đúng danh mục 34 điểm. Heartbeat `OK` sau lượt chạy. [Log và snapshot sau cập nhật](phase-6-7-evidence/heartbeat-production-2026-12-17.json)

### Đối chiếu ngày 23/12/2026

**Phase 7 · READY FOR ACCEPTANCE.** Bản sửa T11 đã qua kiểm thử lại và áp dụng trên production. Hàng T11 trong bảng ngày 15/12 ghi kết quả lần thử đầu.

- CloudWatch Logs có đủ **218/218** khung giờ từ 21:05 ngày 14/12 tới 22:05 ngày 23/12, gồm **168/168** trong tuần đầu. Đếm khung giờ có ít nhất một sự kiện `run_completed` ở chế độ `hourly` từ phút 05 đến trước phút 10, đủ 34 điểm, không lỗi, ghi 68 tệp. Scheduler bật, Heartbeat ở `OK`. [Thời gian và số đếm](../../workshop/static/images/5-Workshop/runs-2026-12-23.json)
- Đã sửa sai lệch giao diện ngày 21/12. Giữ bản sao bảy tệp cũ, cập nhật JS/CSS rồi làm mới cache. Hai HTML và bảy JS/CSS từ CloudFront đều trả 200, khớp `3dfdf47` sau chuẩn hóa CRLF và dùng `max-age=60`. Snapshot 22:05:44 có đủ 34 mã, 0 điểm cũ. [Đối chiếu và SHA-256](../../workshop/static/images/5-Workshop/ui-proof-2026-12-23.json)
- Hai phép thử HTTPS ẩn danh với web bucket và data bucket đều trả 403. [Kết quả S3 và Athena](../../workshop/static/images/5-Workshop/athena-2026-12-23.json)
- Cost Explorer ghi nhận 0,06514 USD trước credits cho bảy ngày UTC trọn vẹn trên toàn tài khoản. [Phạm vi và giới hạn so sánh](COST.md#đối-chiếu-ngày-23122026)
