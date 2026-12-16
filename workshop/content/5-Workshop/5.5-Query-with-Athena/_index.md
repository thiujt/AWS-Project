---
title : "Analyse data with Athena"
date : 2026-12-04
weight : 5
chapter : false
pre : " <b> 5.5. </b> "
---

Athena runs SQL directly on the JSON Lines files in S3, with no database to load. The `air_quality_hourly` table uses **partition projection**: Athena works out the `city` and `dt` partitions from the table settings, so there is no Glue crawler or `MSCK REPAIR TABLE` to run.

#### 1. Choose the workgroup and database

1. Open **Athena → Query editor**.
2. Select the workgroup **`aqi-pipeline-wg`**. It forces query results into `athena-results/` in the data bucket (deleted after 7 days) and **limits each query to 10 MB scanned** to avoid surprise costs.
3. Select the database **`aqi_db`** and the table **`air_quality_hourly`**.

![Athena workgroup and table](/images/5-Workshop/5.5-Query-with-Athena/workgroup.png)

#### 2. Run the sample queries

The SQL files are in `athena/queries/`. Paste each one into the Query editor and click **Run**.

| File | Question it answers |
|---|---|
| `q1_latest_by_city.sql` | Latest AQI for each city |
| `q2_hourly_pattern.sql` | Which hours of the day are the most polluted |
| `q3_city_ranking.sql` | City ranking by average PM2.5 |
| `q4_weekday_vs_weekend.sql` | Weekdays compared with weekends |
| `q5_who_days.sql` | Days whose 24-hour mean PM2.5 exceeds the WHO guideline (15 µg/m³) |
| `q6_daily_trend.sql` | Daily trend |
| `q7_completeness.sql` | Data completeness (hours with values per day) |

Example, `q1_latest_by_city.sql`:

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
With 34 locations, `q4`, `q5` and `q6` read about 24 MB for 90 days, so they exceed the 10 MB limit and Athena cancels them. Run each query for groups of up to 8 locations by adding a `city` condition before `dt`:
{{% /notice %}}

```sql
WHERE city IN ('hcm', 'hanoi', 'danang', 'cantho', 'haiphong', 'hue', 'cao_bang', 'tuyen_quang')
  AND dt >= date_format(current_date - INTERVAL '90' DAY, '%Y-%m-%d')
```

Each result row belongs to a single location, so the results of the groups can simply be combined. All 34 `city` ids are listed in `src/ingest/locations.json`.

![Q1 result](/images/5-Workshop/5.5-Query-with-Athena/q1.png)

![Q5 result](/images/5-Workshop/5.5-Query-with-Athena/q5.png)

{{% notice tip %}}
Always filter on `dt` (and on `city` when you can). With partition projection, Athena reads only the folders it needs, so far less data is scanned: in our run, a query for Hanoi on a single day scanned about 8 KB, while all loaded days for Hanoi scanned about 716 KB. Check the **Data scanned** line under the results.
{{% /notice %}}
