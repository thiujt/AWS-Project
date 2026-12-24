---
title: "Workshop"
date: 2026-12-04
weight: 5
chapter: false
pre: " <b> 5. </b> "
---

## Vietnam Air Quality Data Pipeline on AWS Serverless

On the dashboard, select a province or city to see its current US AQI and how it changed over the past few hours. The pipeline collects Open-Meteo data for 34 representative locations, keeps the history in S3 for Athena queries, and serves a summary through CloudFront. [Open the dashboard](https://d24mmvmp0on6hb.cloudfront.net/)

We deployed the stack in Sydney (`ap-southeast-2`) on 14 December 2026. In our checks, Lambda collected data for all 34 locations on schedule, the 90-day backfill wrote 3,060 partitions, and all seven Athena queries ran successfully. This workshop records the commands we used, what we checked at each step, and the issues we found after deployment. [Deployment evidence](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026)

The AWS CLI figures show selected fields with account and subscriber details masked. Both dashboard screenshots were taken from the running sites. [Source data from the 17 December checks](/images/5-Workshop/checks-2026-12-17.json)

#### Content

1. [Workshop overview](5.1-Workshop-overview/)
2. [Prerequisites](5.2-Prerequisite/)
3. [Deploy the infrastructure with AWS SAM](5.3-Deploy-stack/)
4. [Publish the website and load data](5.4-Publish-and-load-data/)
5. [Analyse data with Athena](5.5-Query-with-Athena/)
6. [Monitoring and alarms](5.6-Monitoring-and-alarms/)
7. [Cost and security](5.7-Cost-and-security/)
8. [Clean up](5.8-Cleanup/)

#### Results and limits

All 168 scheduled slots in the first week passed. A single CAMS model point per province cannot capture differences between neighborhoods. A next step is to match nearby station readings by hour and location and measure seasonal errors.

[Video · 05:12](https://github.com/thiujt/AWS-Project/raw/refs/heads/docs/workshop-report-draft/workshop/demo.mp4) · [VI / EN](https://github.com/thiujt/AWS-Project/blob/docs/workshop-report-draft/workshop/DEMO.md)
