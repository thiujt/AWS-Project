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

The script uploads `index.html`, `about.html` and the `assets/` folder to the web bucket, then asks CloudFront to refresh its cache. Lambda updates `data/dashboard.json` on schedule. CloudFront history shows that the cache invalidation on 14 December 2026 completed.

![Completed cache invalidation in CloudFront history](/images/5-Workshop/5.4-Publish-and-load-data/deploy-web.png)

#### 2. Load historical data (backfill)

```bash
node scripts/backfill.mjs
```

The script invokes Lambda in `backfill` mode in 30-day chunks and groups of up to 8 locations, and by default loads about the **last 90 days** (ending the day before yesterday, because the hourly job owns yesterday and today). It is safe to re-run: each day is overwritten as a whole, so there are no duplicates. For 34 locations and 90 days the script makes 15 Lambda invocations and creates 3,060 partitions.

The figure combines the original S3 inventory check with a saved sample of keys. The team checked the full set of location and date pairs from 14 September through 12 December 2026.

![S3 inventory evidence for the historical backfill](/images/5-Workshop/5.4-Publish-and-load-data/backfill.png)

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

Open **S3 → data bucket → `raw/air_quality/`**. Each `city=.../dt=YYYY-MM-DD/` partition contains one `data.jsonl` file, with one line for each hour. A complete historical day has 24 lines. During AWS verification, the team counted **3,060 keys** for all 34 locations from 14 September to 12 December 2026. [S3 inventory results](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026)

![Six sample daily S3 keys for Hanoi](/images/5-Workshop/5.4-Publish-and-load-data/s3-raw.png)

Both buckets **block public access**. Opening an object's S3 URL directly returns `AccessDenied`; viewers can only reach the site through CloudFront.

#### 5. Open the dashboard

Open `WebsiteUrl` (looks like `https://dxxxxxxxxxxxx.cloudfront.net`). The dashboard shows the selected location's current AQI, a map and a comparison table of the 34 locations, the hourly trend (24 hours, 3 days or the full 7 days) and peak pollution hours, with a Vietnamese/English switch.

On 15 December 2026, the team checked the dashboard at 1,440 px and 375 px. Both layouts showed all 34 locations and let us select a location to view its trend. Direct access to either S3 bucket returned `403`. [Live CloudFront dashboard](https://d24mmvmp0on6hb.cloudfront.net/) · [Desktop and mobile checks](https://github.com/thiujt/AWS-Project/blob/78f9ad33ec5faa0a18e9be41a037be910e935b5c/air-quality-pipeline/docs/PHASE-6-7-CHECKLIST.md#phase-6--dashboard-cloudfront)

![CloudFront dashboard for 34 locations captured on 15 December 2026](/images/5-Workshop/5.4-Publish-and-load-data/dashboard.png)

#### 6. Check the hourly schedule

Open **EventBridge → Scheduler → Schedules → `aqi-pipeline-hourly`**: expression `cron(5 * * * ? *)`, time zone `Asia/Ho_Chi_Minh`, state **Enabled**. After a few hours, the "Updated at" line on the dashboard changes every hour on its own.

![Schedule state and expression from AWS CLI](/images/5-Workshop/5.4-Publish-and-load-data/scheduler.png)

On 23 December, both HTML pages and all seven JS/CSS files served by CloudFront matched commit `3dfdf47` after line-ending normalization. Each had a 60-second cache lifetime. At 22:05 Vietnam time, all 34 locations were current. [CloudFront · JSON](/images/5-Workshop/ui-proof-2026-12-23.json)
#### Dashboard checks after optimization

By 24 December, `main` included the dashboard improvements and the **About the data** guide. The dashboard loads AQI data first and loads the chart library as readers approach the trends or choose the Trends link. About the data explains the limitations of CAMS and links to the Workshop architecture.

Across three Lighthouse runs per version with the same local mobile setup, the initial transfer decreased from about **432 KB to 163 KB**. Median Largest Contentful Paint decreased from **3.98 seconds to 1.99 seconds**. One run after optimization scored 77, while the other two scored 98. The review records local measurements and CloudFront functional checks separately. [UI review and raw measurements](https://github.com/thiujt/AWS-Project/blob/dc65bc7/air-quality-pipeline/docs/UI-SKY-REVIEW.md)
