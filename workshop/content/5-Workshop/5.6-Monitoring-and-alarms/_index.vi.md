---
title : "Giám sát và cảnh báo"
date : 2026-12-04
weight : 6
chapter : false
pre : " <b> 5.6. </b> "
---

#### 1. Logs

Mở **CloudWatch → Log groups → `/aws/lambda/aqi-pipeline-ingest`**. Để kiểm tra một lượt theo lịch, tìm `run_completed` và đọc số điểm thành công, số điểm lỗi, số tệp đã ghi. Lượt 12:05 ngày 17/12 ghi đủ 34 điểm và 68 tệp. Khi cần xem một điểm lỗi, lọc thêm sự kiện `city_failed` theo mã địa điểm. Log được giữ 14 ngày.

![Trích log run_completed của một lượt theo giờ](/images/5-Workshop/5.6-Monitoring-and-alarms/logs.png)

#### 2. Metrics (Embedded Metric Format)

Lambda ghi một dòng JSON theo **Embedded Metric Format (EMF)**. CloudWatch đọc dòng đó để tạo metric. Role Lambda dùng quyền ghi log hiện có cho bước này.

| Metric (namespace `AQIPipeline`) | Ý nghĩa |
|---|---|
| `USAQI` (dimension `City`) | AQI của 5 thành phố lớn (TP. Hồ Chí Minh, Hà Nội, Đà Nẵng, Cần Thơ, Hải Phòng), gắn đúng giờ của số liệu |
| `CitiesFailed` | Số thành phố lỗi trong lần chạy |
| `DataAgeMinutes` | Số phút từ giờ dữ liệu mới nhất tới hiện tại |

![Các giá trị City của metric USAQI trên CloudWatch](/images/5-Workshop/5.6-Monitoring-and-alarms/metrics.png)

#### 3. Dashboard vận hành

Mở `OpsDashboardUrl` (CloudWatch dashboard **`aqi-pipeline-ops`**) gồm: AQI cao nhất mỗi giờ của 5 thành phố lớn, trạng thái các alarm, số lần chạy và lỗi của Lambda, sức khoẻ pipeline (thành phố lỗi, độ tươi dữ liệu) và các log lỗi gần đây.

![Danh sách widget của dashboard CloudWatch từ AWS CLI](/images/5-Workshop/5.6-Monitoring-and-alarms/ops-dashboard.png)

#### 4. Alarms

| Alarm | Khi nào chuyển sang ALARM |
|---|---|
| `aqi-pipeline-aqi-high-<thành phố>` (×5) | AQI lớn nhất vượt `AqiThreshold` (mặc định 150) trong 2 giờ liên tiếp |
| `aqi-pipeline-lambda-errors` | Lambda bị lỗi |
| `aqi-pipeline-cities-failed` | Có thành phố lấy dữ liệu thất bại |
| `aqi-pipeline-heartbeat` | `DataAgeMinutes > 180` ở 9/9 kỳ 15 phút. Biểu thức `FILL(age, 181)` điền 181 vào kỳ thiếu dữ liệu |

Alarm `heartbeat` coi **thiếu dữ liệu là có vấn đề**: nếu pipeline dừng thì không có metric, và "không có số liệu" không có nghĩa là "không khí sạch".

{{% notice info %}}
Lần thử bản đầu trên AWS QA báo `ALARM` sau khoảng **4 giờ 1 phút**. Trong lần thử bản sửa ngày 17/12/2026, alarm QA tại Sydney chuyển sang `ALARM` sau **2 giờ 15 phút 17 giây**, về `OK` khoảng **26 giây** sau điểm phục hồi rồi được xóa. CloudFormation hoàn tất cập nhật production lúc **23:13 ngày 17/12**, giờ Việt Nam. Sau lượt **00:05 ngày 18/12**, Heartbeat ở `OK` với rule 9/9, log ghi đủ 34 điểm và CloudFront trả snapshot mới. [Bằng chứng T11 trên QA](https://github.com/thiujt/AWS-Project/blob/78f9ad33ec5faa0a18e9be41a037be910e935b5c/air-quality-pipeline/docs/phase-6-7-evidence/qa-t11-retest-2026-12-17.json) · [Kết quả xác minh production](/images/5-Workshop/heartbeat-production-2026-12-17.json)
{{% /notice %}}

Mọi alarm gửi email qua SNS cả khi chuyển sang **ALARM** lẫn khi trở lại **OK**.

![Trạng thái tám alarm từ AWS CLI](/images/5-Workshop/5.6-Monitoring-and-alarms/alarms.png)

#### 5. Thử cảnh báo

Để thử đường gửi email, dùng alarm của stack đã được duyệt cho phép thử và gán tên alarm đó vào `TEST_ALARM_NAME`.

```bash
aws cloudwatch set-alarm-state --alarm-name "$TEST_ALARM_NAME" \
  --state-value ALARM --state-reason "Workshop test" \
  --profile fcaj-workshop --region ap-southeast-2
```

Sau khi CloudWatch đánh giá lại, đối chiếu **Alarm history** với email nhận được. Ngày 15/12, nhóm mô phỏng alarm AQI Hà Nội và xác nhận nhận đủ cả email `ALARM` và `OK` (T12). [Kết quả thử CloudWatch → SNS](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026)

Hình dưới trích lịch sử hai lần đổi trạng thái và xác nhận của người nhận. Kết quả công khai đã bỏ địa chỉ email.

![Lịch sử thử cảnh báo và xác nhận nhận hai email](/images/5-Workshop/5.6-Monitoring-and-alarms/alarm-email.png)

Để đo riêng thời gian Heartbeat (T11), nhóm dùng alarm QA và metric riêng, tắt action gửi SNS. Sau điểm khỏe đầu tiên, nhóm để metric trống tới khi alarm chuyển sang `ALARM`, gửi điểm mới để xác minh `OK`, rồi xóa alarm tạm. Scheduler của stack chính tiếp tục chạy trong suốt phép thử.

#### Kiểm tra từng giờ

Từ 21:05 ngày 14/12 tới 22:05 ngày 23/12 (giờ Việt Nam), log có đủ 218/218 khung giờ. Trong năm phút đầu mỗi khung có ít nhất một lượt hoàn tất với 34 điểm thành công, 0 lỗi và 68 tệp ghi ra. Tuần đầu đạt 168/168. [CloudWatch · JSON](/images/5-Workshop/runs-2026-12-23.json)

![CloudWatch Logs](/images/5-Workshop/weekly.png)
#### Đối chiếu kiểm thử và xử lý sự cố

| Tình huống | Kết quả kiểm tra | Minh chứng |
|---|---|---|
| Chạy lại cùng giờ | Hai lần chạy ghi lại đúng khóa theo điểm và ngày. Số giờ duy nhất được kiểm tra bằng Q7. | T01–T02, Q7 |
| API trả lỗi ở toàn bộ 34 điểm | Lambda QA báo lỗi, snapshot giữ ETag cũ, alarm lỗi kích hoạt SNS. | T03 trên stack QA |
| Thiếu dữ liệu theo lịch | Heartbeat lần đầu báo sau khoảng 4 giờ 1 phút. Với rule mới, phép thử riêng đạt 2 giờ 15 phút 17 giây và về `OK` khoảng 26 giây sau điểm phục hồi. | T11 lần đầu và lần thử lại |
| Web và S3 | Dashboard qua CloudFront trả 200. Truy cập ẩn danh trực tiếp hai bucket trả 403. | T14–T16 và phép thử ngày 23/12 |
| Lỗi mạng hoặc dữ liệu không hợp lệ | Dashboard hiện trạng thái tương ứng và khôi phục sau khi người xem chọn thử lại. | T19 trên Chrome với phản hồi giả lập |

Khi alarm báo muộn, nhóm xem lịch sử trạng thái và điểm metric CloudWatch, rồi thử rule mới trên môi trường QA. Quy tắc dùng `FILL(age, 181)` cho kỳ thiếu, với ngưỡng 180 trong 9 kỳ, mỗi kỳ 15 phút. Giá trị 181 là quy ước cho kỳ thiếu. Nó không phải tuổi dữ liệu đo được. Phép thử thời gian đã tắt gửi email. Hai email thử nghiệm `ALARM` và `OK` được xác nhận qua ca T12 riêng. [Ma trận kiểm thử và bằng chứng Phase 7](https://github.com/thiujt/AWS-Project/blob/dc65bc7/air-quality-pipeline/docs/PHASE-6-7-CHECKLIST.md)
