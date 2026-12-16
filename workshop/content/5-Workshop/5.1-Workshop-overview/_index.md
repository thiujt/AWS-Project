---
title : "Workshop overview"
date : 2026-12-04
weight : 1
chapter : false
pre : " <b> 5.1. </b> "
---

#### The problem

People in Vietnam's big cities often want to know "is the air OK today?" before going out, but the data is spread across many apps and the history is hard to look back on. This workshop builds a small, low-cost, automated system that:

+ Every hour fetches air-quality values (US AQI, PM2.5, PM10, CO, NO₂, SO₂, O₃) at 34 locations, one for each province or city.
+ Keeps the full history for SQL analysis.
+ Shows a public dashboard: current AQI, hourly trend, peak pollution hours over 7 days and a comparison table of all locations.
+ Sends an email when AQI goes above a threshold or when the pipeline stops working.

**Data source:** the [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api), no API key required. This is **CAMS atmospheric model data**, not ground-station readings, so it is for reference only and is not medical advice.

#### Architecture

![Architecture diagram](/images/5-Workshop/5.1-Workshop-overview/architecture.png)

{{% notice info %}}
The team drew this diagram in draw.io with the AWS Architecture Icons. The `.drawio` source and the `.xml` export are in the project repository.
{{% /notice %}}

Data flow:

1. **Amazon EventBridge Scheduler** invokes the Lambda function at **minute 05 of every hour** (time zone `Asia/Ho_Chi_Minh`).
2. **AWS Lambda** (Node.js 22, Arm64) calls Open-Meteo for the 34 locations in parallel batches of 8, validates the data, then:
   + writes raw **JSON Lines** to the **S3 data bucket** under `raw/air_quality/city=<city>/dt=<date>/data.jsonl`;
   + writes one summary file, `data/dashboard.json`, to the **S3 web bucket**;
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

The workload is tiny (one short run every hour), so a server running 24/7 would be wasteful and would need patching and backups. With Lambda and S3 you only pay while the code runs, it scales on its own, and there is no server to manage. The website is static, so S3 + CloudFront is enough and no web server is needed.
