-- Q5: Days whose 24-hour mean PM2.5 exceeds the WHO 2021 guideline (15 µg/m³), last 90 days.
-- Days with fewer than 18 hourly values are excluded.
WITH daily AS (
  SELECT city, dt, AVG(pm2_5) AS avg_pm25, COUNT(pm2_5) AS n
  FROM air_quality_hourly
  WHERE dt >= date_format(current_date - INTERVAL '90' DAY, '%Y-%m-%d')
  GROUP BY city, dt
)
SELECT city,
       COUNT_IF(avg_pm25 > 15)                                  AS days_over_who,
       COUNT(*)                                                 AS days_total,
       ROUND(100.0 * COUNT_IF(avg_pm25 > 15) / COUNT(*), 1)     AS pct_days_over_who
FROM daily
WHERE n >= 18
GROUP BY city
ORDER BY days_over_who DESC;
