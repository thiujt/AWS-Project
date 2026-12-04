---
title : "Giám sát và cảnh báo"
date : 2026-12-04
weight : 6
chapter : false
pre : " <b> 5.6. </b> "
---

#### 1. Logs

Mở **CloudWatch → Log groups → `/aws/lambda/aqi-pipeline-ingest`** (giữ log 14 ngày). Lambda ghi log dạng JSON có cấu trúc: mỗi thành phố một sự kiện `city_ingested` (số bản ghi, số file đã ghi, thời gian xử lý) hoặc `city_failed` (lý do lỗi), và cuối mỗi lần chạy một sự kiện `run_completed` tổng kết.

![CloudWatch Logs](/images/5-Workshop/5.6-Monitoring-and-alarms/logs.png)

#### 2. Metrics (Embedded Metric Format)

Lambda không gọi API `PutMetricData`. Thay vào đó nó in ra log một dòng JSON theo **Embedded Metric Format**, và CloudWatch tự tách thành metric. Cách này rẻ hơn, nhanh hơn và không cần thêm quyền IAM.

| Metric (namespace `AQIPipeline`) | Ý nghĩa |
|---|---|
| `USAQI` (dimension `City`) | AQI theo từng thành phố, gắn đúng giờ của số liệu |
| `CitiesFailed` | Số thành phố lỗi trong lần chạy |
| `DataAgeMinutes` | Số phút từ giờ dữ liệu mới nhất tới hiện tại |

![Metrics trong CloudWatch](/images/5-Workshop/5.6-Monitoring-and-alarms/metrics.png)

#### 3. Dashboard vận hành

Mở `OpsDashboardUrl` (CloudWatch dashboard **`aqi-pipeline-ops`**) gồm: AQI cao nhất mỗi giờ của 5 thành phố, trạng thái các alarm, số lần chạy và lỗi của Lambda, sức khoẻ pipeline (thành phố lỗi, độ tươi dữ liệu) và các log lỗi gần đây.

![CloudWatch dashboard](/images/5-Workshop/5.6-Monitoring-and-alarms/ops-dashboard.png)

#### 4. Alarms

| Alarm | Khi nào chuyển sang ALARM |
|---|---|
| `aqi-pipeline-aqi-high-<thành phố>` (×5) | AQI lớn nhất vượt `AqiThreshold` (mặc định 150) trong 2 giờ liên tiếp |
| `aqi-pipeline-lambda-errors` | Lambda bị lỗi |
| `aqi-pipeline-cities-failed` | Có thành phố lấy dữ liệu thất bại |
| `aqi-pipeline-heartbeat` | Dữ liệu cũ hơn 3 giờ, **hoặc** pipeline ngừng gửi metric trong 2 giờ |

Alarm `heartbeat` coi **thiếu dữ liệu là có vấn đề** (missing = breaching): nếu pipeline dừng thì không có metric, và "không có số liệu" không có nghĩa là "không khí sạch".

Mọi alarm gửi email qua SNS cả khi chuyển sang **ALARM** lẫn khi trở lại **OK**.

![Danh sách alarm](/images/5-Workshop/5.6-Monitoring-and-alarms/alarms.png)

#### 5. Thử cảnh báo

**Cách nhanh (chỉ mô phỏng trạng thái):** ép một alarm sang ALARM để kiểm tra email.

```bash
aws cloudwatch set-alarm-state --alarm-name aqi-pipeline-aqi-high-hanoi \
  --state-value ALARM --state-reason "Workshop test" \
  --profile fcaj-workshop --region ap-southeast-2
```

Trong vài giây bạn nhận email "ALARM: aqi-pipeline-aqi-high-hanoi". Ở lần đánh giá kế tiếp, alarm tự trở lại trạng thái đúng theo dữ liệu thật.

![Email cảnh báo](/images/5-Workshop/5.6-Monitoring-and-alarms/alarm-email.png)

**Cách thật (pipeline ngừng chạy):** tắt lịch chạy rồi chờ khoảng 2 giờ, alarm `heartbeat` sẽ chuyển sang ALARM.

```bash
sam deploy --parameter-overrides AlertEmail=<email> ScheduleState=DISABLED
```

Sau khi kiểm tra xong, triển khai lại với `ScheduleState=ENABLED` để bật lại lịch chạy.
