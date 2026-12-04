-- Q7: Data quality — days that do not have exactly 24 distinct hours (last 30 full days).
-- An empty result means the pipeline stored complete, duplicate-free data.
SELECT city, dt, COUNT(*) AS rows_stored, COUNT(DISTINCT ts_local) AS distinct_hours
FROM air_quality_hourly
WHERE dt >= date_format(current_date - INTERVAL '30' DAY, '%Y-%m-%d')
  AND dt <  date_format(current_date - INTERVAL '1' DAY, '%Y-%m-%d')
GROUP BY city, dt
HAVING COUNT(*) <> 24 OR COUNT(DISTINCT ts_local) <> 24
ORDER BY dt DESC, city;
