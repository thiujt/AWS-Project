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
2. Chọn workgroup **`aqi-pipeline-wg`**. Workgroup bắt buộc lưu kết quả vào `athena-results/` của data bucket (tự xoá sau 7 ngày) và giới hạn lượng quét mỗi truy vấn ở **10 MiB (10.485.760 byte)**.
3. Chọn database **`aqi_db`**, bảng **`air_quality_hourly`**.

![Cấu hình workgroup Athena từ AWS CLI](/images/5-Workshop/5.5-Query-with-Athena/workgroup.png)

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
Với `q4`, `q5` và `q6`, giữ khoảng 90 ngày và chia 34 điểm thành năm nhóm, mỗi nhóm tối đa tám điểm. Thêm điều kiện `city` vào trước `dt`:
{{% /notice %}}

```sql
WHERE city IN ('hcm', 'hanoi', 'danang', 'cantho', 'haiphong', 'hue', 'cao_bang', 'tuyen_quang')
  AND dt >= date_format(current_date - INTERVAL '90' DAY, '%Y-%m-%d')
```

Mỗi dòng kết quả thuộc một điểm, nên có thể nối kết quả của các nhóm rồi sắp xếp theo `ORDER BY` của câu gốc. Danh sách 34 mã `city` nằm trong `src/ingest/locations.json`.

Trong lượt nghiệm thu, **Q1–Q7 đều chạy thành công**. Q1 trả 34 dòng, Q5 trả 34 dòng sau khi ghép nhóm và Q7 trả 0 dòng lỗi về số giờ. Với mỗi câu Q4–Q6, năm nhóm quét tổng cộng 24.287.983 byte, nhóm lớn nhất quét 5.738.674 byte và nằm trong giới hạn mỗi truy vấn. [Kết quả Q1–Q7 và kiểm tra workgroup](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026)

Hai hình dưới lấy từ kết quả Athena đã lưu. Q1 quét 767.859 byte. Hình Q5 hiển thị nhóm hai điểm cuối, còn bảng đủ 34 điểm được ghép từ năm nhóm. SQL lấy cả ngày bắt đầu và ngày hiện tại nếu ngày đó đủ số giờ, nên `days_total` trong ví dụ có thể là 91.

![Trích kết quả Q1 kèm số byte Athena đã quét](/images/5-Workshop/5.5-Query-with-Athena/q1.png)

![Trích kết quả Q5 của nhóm hai điểm](/images/5-Workshop/5.5-Query-with-Athena/q5.png)

{{% notice tip %}}
Luôn lọc theo `dt` (và `city` nếu có thể). Nhờ partition projection, Athena chỉ đọc các thư mục cần thiết, nên lượng quét giảm rõ rệt: trong lần chạy của nhóm, một truy vấn chỉ lấy Hà Nội trong một ngày quét khoảng 8 KB, còn lấy mọi ngày của Hà Nội quét khoảng 716 KB. Xem dòng **Data scanned** dưới kết quả.
{{% /notice %}}

Theo biên bản triển khai, Q2 trả 816 dòng và Q3 trả 34 dòng. Lịch sử Athena xác nhận mỗi truy vấn quét 8.250.144 byte. Ngày 23/12 chỉ đọc lại được metadata, không lấy lại được bảng kết quả. [Athena · JSON](/images/5-Workshop/athena-2026-12-23.json)

![Q2 & Q3](/images/5-Workshop/analysis.png)
