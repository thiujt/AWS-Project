-- Q3: City ranking by average PM2.5, last 30 days
SELECT city,
       ROUND(AVG(pm2_5), 1) AS avg_pm25,
       ROUND(MAX(us_aqi))   AS max_aqi,
       COUNT(*)             AS hours
FROM air_quality_hourly
WHERE dt >= date_format(current_date - INTERVAL '30' DAY, '%Y-%m-%d')
GROUP BY city
ORDER BY avg_pm25 DESC;
