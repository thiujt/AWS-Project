---
title: "Proposal"
weight: 2
pre: " <b>2. </b> "
---

## Problem and scope

People need to see the current US AQI and when fine particle concentrations tend to peak. The project provides an hourly dashboard for all 34 provinces and municipalities, using one CAMS model point per location from Open-Meteo.

## Architecture

EventBridge Scheduler invokes Lambda at minute 05 each hour. Lambda writes raw JSON Lines to a private S3 data bucket and publishes a separate dashboard snapshot to a private web bucket. Glue and Athena query the history. CloudFront serves the dashboard over HTTPS. CloudWatch and SNS handle monitoring and alerts.

## Milestones and acceptance

| Stage | Expected result |
|---|---|
| Design | Validate the source API, data contract, AWS permissions and cost assumptions. |
| Build and deploy | Collect hourly data, backfill 90 days, run Athena queries, and publish the website. |
| Verify and hand over | Test the full path, measure operations and cost, document rollback and cleanup, and prepare the demo. |

## Cost and risks

The 30-day estimate for 34 locations with one 90-day backfill is **USD 7.19** before credits and tax. The monthly budget is **USD 10**. A model grid point can differ from a local sensor. Delayed or failed ingestion can stale the dashboard, so the page shows the snapshot’s age and CloudWatch alarms on missing data. S3 is private and the web origin uses CloudFront Origin Access Control.

[Master Plan v2.2](https://github.com/thiujt/AWS-Project/blob/docs/workshop-report-draft/AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md) · [Cost assumptions and evidence](https://github.com/thiujt/AWS-Project/blob/docs/workshop-report-draft/air-quality-pipeline/docs/COST.md)
