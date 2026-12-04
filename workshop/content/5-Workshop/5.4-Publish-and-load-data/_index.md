---
title : "Publish the website and load data"
date : 2026-12-04
weight : 4
chapter : false
pre : " <b> 5.4. </b> "
---

#### 1. Upload the website

```bash
node scripts/deploy-web.mjs
```

The script uploads only allow-listed files (`index.html`, `about.html` and the `assets/` folder) to the web bucket with the right `Content-Type` and `Cache-Control`, then creates a **CloudFront invalidation** so viewers get the new version. `data/dashboard.json` is written by Lambda, so the script never touches it.

![deploy-web output](/images/5-Workshop/5.4-Publish-and-load-data/deploy-web.png)

#### 2. Load historical data (backfill)

```bash
node scripts/backfill.mjs
```

The script invokes Lambda in `backfill` mode in 30-day chunks and by default loads about the **last 90 days** (ending the day before yesterday, because the hourly job owns yesterday and today). It is safe to re-run: each day is overwritten as a whole, so there are no duplicates.

![backfill output](/images/5-Workshop/5.4-Publish-and-load-data/backfill.png)

#### 3. Run one hourly job now

The first scheduled run is at minute 05 of the next hour. To get data right away:

```bash
aws lambda invoke --function-name aqi-pipeline-ingest \
  --cli-binary-format raw-in-base64-out --payload '{"mode":"hourly"}' \
  --profile fcaj-workshop --region ap-southeast-2 out.json
cat out.json
```

A good result contains `"citiesOk": 5, "citiesFailed": []`.

#### 4. Check the data in S3

Open **S3 → data bucket → `raw/air_quality/`**: each city has a `city=...` folder, and inside are `dt=YYYY-MM-DD/` folders holding `data.jsonl` (24 lines, one per hour).

![Raw data in S3](/images/5-Workshop/5.4-Publish-and-load-data/s3-raw.png)

Both buckets **block public access**. Opening an object's S3 URL directly returns `AccessDenied`; viewers can only reach the site through CloudFront.

#### 5. Open the dashboard

Open `WebsiteUrl` (looks like `https://dxxxxxxxxxxxx.cloudfront.net`). The dashboard shows the selected city's current AQI, cards for the 5 cities, the 7-day trend, peak pollution hours and the ranking table, with a Vietnamese/English switch.

![Dashboard on CloudFront](/images/5-Workshop/5.4-Publish-and-load-data/dashboard.png)

#### 6. Check the hourly schedule

Open **EventBridge → Scheduler → Schedules → `aqi-pipeline-hourly`**: expression `cron(5 * * * ? *)`, time zone `Asia/Ho_Chi_Minh`, state **Enabled**. After a few hours, the "Updated at" line on the dashboard changes every hour on its own.

![EventBridge Scheduler schedule](/images/5-Workshop/5.4-Publish-and-load-data/scheduler.png)
