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

The script invokes Lambda in `backfill` mode in 30-day chunks and groups of up to 8 locations, and by default loads about the **last 90 days** (ending the day before yesterday, because the hourly job owns yesterday and today). It is safe to re-run: each day is overwritten as a whole, so there are no duplicates. For 34 locations and 90 days the script makes 15 Lambda invocations and creates 3,060 partitions.

![backfill output](/images/5-Workshop/5.4-Publish-and-load-data/backfill.png)

#### 3. Run one hourly job now

The first scheduled run is at minute 05 of the next hour. To get data right away:

```bash
aws lambda invoke --function-name aqi-pipeline-ingest \
  --cli-binary-format raw-in-base64-out --payload '{"mode":"hourly"}' \
  --profile fcaj-workshop --region ap-southeast-2 out.json
cat out.json
```

A good result contains `"citiesOk": 34, "citiesFailed": []`, along with `"filesWritten": 68` (yesterday and today for 34 locations).

#### 4. Check the data in S3

Open **S3 → data bucket → `raw/air_quality/`**: each city has a `city=...` folder, and inside are `dt=YYYY-MM-DD/` folders holding `data.jsonl` (24 lines, one per hour).

![Raw data in S3](/images/5-Workshop/5.4-Publish-and-load-data/s3-raw.png)

Both buckets **block public access**. Opening an object's S3 URL directly returns `AccessDenied`; viewers can only reach the site through CloudFront.

#### 5. Open the dashboard

Open `WebsiteUrl` (looks like `https://dxxxxxxxxxxxx.cloudfront.net`). The dashboard shows the selected location's current AQI, a map and a comparison table of the 34 locations, the hourly trend (24 hours, 3 days or the full 7 days) and peak pollution hours, with a Vietnamese/English switch.

![Dashboard on CloudFront](/images/5-Workshop/5.4-Publish-and-load-data/dashboard.png)

#### 6. Check the hourly schedule

Open **EventBridge → Scheduler → Schedules → `aqi-pipeline-hourly`**: expression `cron(5 * * * ? *)`, time zone `Asia/Ho_Chi_Minh`, state **Enabled**. After a few hours, the "Updated at" line on the dashboard changes every hour on its own.

![EventBridge Scheduler schedule](/images/5-Workshop/5.4-Publish-and-load-data/scheduler.png)
