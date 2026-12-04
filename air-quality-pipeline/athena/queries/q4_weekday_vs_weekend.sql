-- Q4: Weekday vs weekend average PM2.5, last 90 days
SELECT city,
       CASE WHEN day_of_week(CAST(dt AS DATE)) IN (6, 7) THEN 'weekend' ELSE 'weekday' END AS day_type,
       ROUND(AVG(pm2_5), 1) AS avg_pm25
FROM air_quality_hourly
WHERE dt >= date_format(current_date - INTERVAL '90' DAY, '%Y-%m-%d')
GROUP BY 1, 2
ORDER BY 1, 2;
