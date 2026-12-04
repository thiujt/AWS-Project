-- Q6: Daily max AQI and mean PM2.5 per city, last 90 days (for a trend chart)
SELECT dt, city, MAX(us_aqi) AS max_aqi, ROUND(AVG(pm2_5), 1) AS avg_pm25
FROM air_quality_hourly
WHERE dt >= date_format(current_date - INTERVAL '90' DAY, '%Y-%m-%d')
GROUP BY dt, city
ORDER BY dt, city;
