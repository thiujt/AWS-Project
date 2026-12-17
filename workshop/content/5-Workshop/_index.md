---
title: "Workshop"
date: 2026-12-04
weight: 5
chapter: false
pre: " <b> 5. </b> "
---

# Vietnam Air Quality Data Pipeline on AWS Serverless

#### Overview

In this workshop you build a **serverless data pipeline** that collects hourly air-quality data at 34 locations, one for each province or city of Vietnam, stores it in an **Amazon S3 data lake**, analyses it with **Amazon Athena** and shows it on a **public dashboard served by Amazon CloudFront**. The whole system is monitored with **Amazon CloudWatch** and sends alerts through **Amazon SNS**.

The infrastructure is defined in **AWS SAM** so the team can recreate the same configuration in Sydney (`ap-southeast-2`). Open the [project dashboard](https://d24mmvmp0on6hb.cloudfront.net/) to select a location on the map and compare its latest AQI with the hourly trend.

In the team's deployment on 14 December 2026, scheduled Lambda runs collected data for all 34 locations, the 90-day backfill created 3,060 partitions, and all seven Athena queries succeeded. The sections below document the procedure and the verified results. [Deployment evidence](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026)

After this workshop you will know how to:

+ Schedule an **AWS Lambda** function with **Amazon EventBridge Scheduler**.
+ Design a **data lake** partitioned by city and date, and query it with **Athena** using **partition projection** in the **AWS Glue Data Catalog**.
+ Serve a static website from a **private S3 bucket** through **CloudFront Origin Access Control (OAC)**.
+ Publish metrics with **CloudWatch Embedded Metric Format (EMF)**, create **alarms** and receive email through **SNS**.
+ Apply **least privilege**, encryption and public-access blocking to S3.
+ Estimate and control cost, then **clean up** every resource.

#### Content

1. [Workshop overview](5.1-Workshop-overview/)
2. [Prerequisites](5.2-Prerequisite/)
3. [Deploy the infrastructure with AWS SAM](5.3-Deploy-stack/)
4. [Publish the website and load data](5.4-Publish-and-load-data/)
5. [Analyse data with Athena](5.5-Query-with-Athena/)
6. [Monitoring and alarms](5.6-Monitoring-and-alarms/)
7. [Cost and security](5.7-Cost-and-security/)
8. [Clean up](5.8-Cleanup/)
