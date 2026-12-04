-- Q2: Average PM2.5 by hour of day (Vietnam time), last 30 days
SELECT city, local_hour, ROUND(AVG(pm2_5), 1) AS avg_pm25
FROM air_quality_hourly
WHERE dt >= date_format(current_date - INTERVAL '30' DAY, '%Y-%m-%d')
GROUP BY city, local_hour
ORDER BY city, local_hour;
