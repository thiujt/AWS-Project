---
title : "Workshop overview"
date : 2026-12-04
weight : 1
chapter : false
pre : " <b> 5.1. </b> "
---

#### The problem

Alongside the latest AQI, we wanted to answer two questions from the stored data. At what time of day is PM2.5 usually highest? Over the 90 days we backfilled, how often did each location exceed the 24-hour PM2.5 reference level? The dashboard shows recent trends, and Athena queries the daily history for questions that need a longer period.

**Data source:** the [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api), no API key required. This is **CAMS atmospheric model data**, not ground-station readings, so it is for reference only and is not medical advice.

#### Architecture

<!-- ![Architecture diagram](/images/5-Workshop/5.1-Workshop-overview/architecture.png) -->

Technical reference from the 21 December integration branch. The diagram was generated with AI assistance and still needs the team’s own revisions and sign-off. [Draw.io](/images/5-Workshop/5.1-Workshop-overview/architecture-reference.drawio) · [XML](/images/5-Workshop/5.1-Workshop-overview/architecture-reference.xml)

![Reference architecture for the 34-location air quality pipeline in Sydney](/images/5-Workshop/5.1-Workshop-overview/architecture-reference.png)

Data flow:

1. **Amazon EventBridge Scheduler** invokes the Lambda function at **minute 05 of every hour** (time zone `Asia/Ho_Chi_Minh`).
2. **AWS Lambda** (Node.js 22, Arm64) calls Open-Meteo for the 34 locations in parallel batches of 8, validates the data, then:
   + writes raw **JSON Lines** to the **S3 data bucket** under `raw/air_quality/city=<city>/dt=<date>/data.jsonl`;
   + writes `data/dashboard.json` to the **S3 web bucket** after a run with valid data. If all 34 locations fail, the published snapshot stays in place;
   + writes logs and metrics (EMF) to **CloudWatch**.
3. **Amazon CloudFront** serves the website (HTML, CSS, JS and `dashboard.json`) from the private web bucket through **OAC**, over HTTPS only.
4. **Amazon Athena** queries the data bucket with SQL, using the `air_quality_hourly` table in the **AWS Glue Data Catalog** with partition projection (no crawler needed).
5. **CloudWatch Alarms** watch AQI, Lambda errors, failed cities and data freshness; on every state change they email you through **Amazon SNS**.

#### AWS services used

| Service | Role |
|---|---|
| Amazon EventBridge Scheduler | Runs the job every hour |
| AWS Lambda | Fetches, validates and transforms data, publishes metrics |
| Amazon S3 | Data lake (raw data, Athena results) and website storage |
| AWS Glue Data Catalog | Table definition for Athena (partition projection) |
| Amazon Athena | SQL analysis |
| Amazon CloudFront | Delivers the public dashboard over HTTPS |
| Amazon CloudWatch | Logs, metrics, operations dashboard, alarms |
| Amazon SNS | Email alerts |
| AWS IAM | Separate least-privilege roles for Lambda and Scheduler |
| AWS CloudFormation / SAM | Deploys all infrastructure from `template.yaml` |

#### Why not EC2?

Ingest runs once an hour. We use Lambda to process the data, S3 to keep the history, and CloudFront to serve the site files. To add a monitoring location, we update the location catalog and reuse the same schedule.
