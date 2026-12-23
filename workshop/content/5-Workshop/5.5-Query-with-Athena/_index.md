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
2. Select the workgroup **`aqi-pipeline-wg`**. It writes query results to `athena-results/` in the data bucket (deleted after 7 days) and caps the scan at **10 MiB (10,485,760 bytes)** per query.
3. Select the database **`aqi_db`** and the table **`air_quality_hourly`**.

![Athena workgroup configuration from AWS CLI](/images/5-Workshop/5.5-Query-with-Athena/workgroup.png)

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
For `q4`, `q5` and `q6`, keep the 90-day window and split the 34 locations into five groups of up to eight. Add a `city` condition before `dt`:
{{% /notice %}}

```sql
WHERE city IN ('hcm', 'hanoi', 'danang', 'cantho', 'haiphong', 'hue', 'cao_bang', 'tuyen_quang')
  AND dt >= date_format(current_date - INTERVAL '90' DAY, '%Y-%m-%d')
```

Each result row belongs to one location. Combine the batches and sort by the original query's `ORDER BY` columns. All 34 `city` IDs are listed in `src/ingest/locations.json`.

In AWS verification, **Q1–Q7 all succeeded**. Q1 returned 34 rows, Q5 returned 34 rows after combining the batches, and Q7 returned zero rows with an invalid hourly count. For each of Q4–Q6, the five batches scanned 24,287,983 bytes in total. The largest batch scanned 5,738,674 bytes and stayed within the per-query cap. [Q1–Q7 results and workgroup checks](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026)

The figures below use Athena's stored results. Q1 scanned 767,859 bytes. The Q5 figure shows the final two-location batch, with five batches covering all 34 locations. The SQL includes the start date and can include the current day when enough hours are present, so the example can show 91 in `days_total`.

![Q1 result excerpt and bytes scanned](/images/5-Workshop/5.5-Query-with-Athena/q1.png)

![Q5 result excerpt from one two-location batch](/images/5-Workshop/5.5-Query-with-Athena/q5.png)

{{% notice tip %}}
Always filter on `dt` (and on `city` when you can). With partition projection, Athena reads only the folders it needs, so far less data is scanned: in our run, a query for Hanoi on a single day scanned about 8 KB, while all loaded days for Hanoi scanned about 716 KB. Check the **Data scanned** line under the results.
{{% /notice %}}

The deployment record lists 816 rows for Q2 and 34 for Q3. Athena history confirms 8,250,144 bytes scanned per query. On 23 December only the execution metadata was retrievable. [Athena · JSON](/images/5-Workshop/athena-2026-12-23.json)

![Q2 & Q3](/images/5-Workshop/analysis.png)
