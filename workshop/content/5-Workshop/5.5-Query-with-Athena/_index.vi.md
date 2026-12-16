---
title : "Phân tích dữ liệu với Athena"
date : 2026-12-04
weight : 5
chapter : false
pre : " <b> 5.5. </b> "
---

Athena truy vấn trực tiếp các file JSON Lines trên S3 bằng SQL, không cần nạp vào cơ sở dữ liệu. Bảng `air_quality_hourly` dùng **partition projection**: Athena tự suy ra các phân vùng `city` và `dt` từ cấu hình bảng, nên không cần chạy Glue crawler hay `MSCK REPAIR TABLE`.

#### 1. Chọn workgroup và database

1. Mở **Athena → Query editor**.
2. Chọn workgroup **`aqi-pipeline-wg`**. Workgroup này bắt buộc lưu kết quả vào `athena-results/` của data bucket (tự xoá sau 7 ngày) và **giới hạn mỗi truy vấn quét tối đa 10 MB** để tránh chi phí bất ngờ.
3. Chọn database **`aqi_db`**, bảng **`air_quality_hourly`**.

![Athena workgroup và bảng](/images/5-Workshop/5.5-Query-with-Athena/workgroup.png)

#### 2. Chạy các truy vấn mẫu

Các câu SQL nằm trong `athena/queries/`. Dán từng câu vào Query editor và bấm **Run**.

| File | Câu hỏi trả lời |
|---|---|
| `q1_latest_by_city.sql` | AQI mới nhất của từng thành phố |
| `q2_hourly_pattern.sql` | Giờ nào trong ngày ô nhiễm nhất |
| `q3_city_ranking.sql` | Xếp hạng thành phố theo PM2.5 trung bình |
| `q4_weekday_vs_weekend.sql` | Ngày thường so với cuối tuần |
| `q5_who_days.sql` | Số ngày PM2.5 trung bình 24 giờ vượt khuyến cáo WHO (15 µg/m³) |
| `q6_daily_trend.sql` | Xu hướng theo ngày |
| `q7_completeness.sql` | Độ đầy đủ của dữ liệu (số giờ có số liệu mỗi ngày) |

Ví dụ `q1_latest_by_city.sql`:

```sql
SELECT city, ts_local, us_aqi, pm2_5, pm10
FROM (
  SELECT city, ts_local, us_aqi, pm2_5, pm10,
         row_number() OVER (PARTITION BY city ORDER BY ts_local DESC) AS rn
  FROM air_quality_hourly
  WHERE dt >= date_format(current_date - INTERVAL '2' DAY, '%Y-%m-%d')
)
WHERE rn = 1
ORDER BY us_aqi DESC;
```

{{% notice note %}}
Với 34 điểm, `q4`, `q5` và `q6` đọc khoảng 24 MB cho 90 ngày nên vượt giới hạn 10 MB và bị Athena huỷ. Hãy chạy mỗi câu theo từng nhóm tối đa 8 điểm, bằng cách thêm điều kiện `city` vào trước `dt`:
{{% /notice %}}

```sql
WHERE city IN ('hcm', 'hanoi', 'danang', 'cantho', 'haiphong', 'hue', 'cao_bang', 'tuyen_quang')
  AND dt >= date_format(current_date - INTERVAL '90' DAY, '%Y-%m-%d')
```

Mỗi dòng kết quả chỉ thuộc một điểm, nên có thể ghép kết quả của các nhóm lại với nhau. Danh sách đủ 34 mã `city` nằm trong `src/ingest/locations.json`.

![Kết quả Q1](/images/5-Workshop/5.5-Query-with-Athena/q1.png)

![Kết quả Q5](/images/5-Workshop/5.5-Query-with-Athena/q5.png)

{{% notice tip %}}
Luôn lọc theo `dt` (và `city` nếu có thể). Nhờ partition projection, Athena chỉ đọc các thư mục cần thiết, nên lượng quét giảm rõ rệt: trong lần chạy của nhóm, một truy vấn chỉ lấy Hà Nội trong một ngày quét khoảng 8 KB, còn lấy mọi ngày của Hà Nội quét khoảng 716 KB. Xem dòng **Data scanned** dưới kết quả.
{{% /notice %}}
