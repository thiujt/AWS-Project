---
title : "Cost and security"
date : 2026-12-04
weight : 7
chapter : false
pre : " <b> 5.7. </b> "
---

#### Cost estimate

Estimated with the **AWS Pricing Calculator** for 30 days of one stack in Sydney, before credits, free tier and tax: **about $6.21/month**. The table below is the original estimate for 5 locations.

| Service | Main assumption | USD/month |
|---|---|---:|
| Lambda (Arm64, 256 MB) | 750 invocations × 8 s | 0.02 |
| EventBridge Scheduler | 750 invocations | 0.00 |
| S3 Standard | 0.05 GB, 9,000 PUT/LIST, 20,000 GET | 0.06 |
| Athena | 200 queries × 10 MB minimum | 0.01 |
| CloudFront | 1 GB, 20,000 HTTPS requests | 0.14 |
| CloudWatch | 7 custom metrics, 8 alarms, 1 dashboard, logs | 5.97 |
| SNS | 100 emails | 0.00 |
| **Total** | | **≈ 6.21** |

![Phase 0 Pricing Calculator export excerpt](/images/5-Workshop/5.7-Cost-and-security/pricing-calculator.png)

**Takeaway:** about 96% of the cost is CloudWatch, mostly the **dashboard ($3/month)** and the custom metrics. Data processing (Lambda, S3, Athena) costs less than $0.10/month. To cut cost, you could drop the CloudWatch dashboard and keep only the key alarms.

**After extending to 34 locations**, we estimate **about $7.19** for 30 days including one 90-day backfill. The increase comes from CloudFront (larger data file, +$0.60), S3 PUT requests (+$0.26), CloudWatch logs (+$0.07) and Lambda run time (+$0.06). The number of custom metrics and alarms stays the same because only the 5 major cities have their own `USAQI` metric.

The first week's actual cost will be added after seven consecutive days of operation. Use **Billing → Bills** or **Cost Explorer** for the matching period and note whether the figure includes credits. [Cost assumptions for 34 locations](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/COST.md#kịch-bản-mở-rộng-34-điểm-đại-diện)

At **00:21 on 18 December 2026**, Vietnam time, AWS Budgets showed **USD 0.13 in month-to-date account spend**, before credits and tax, against the **USD 10** budget. This is an interim reading. The seven-day billing check is due after **21:05 on 21 December** if scheduled runs continue. [Filtered AWS evidence](/images/5-Workshop/interim-budget-2026-12-18.json)

<!-- ![Actual cost](/images/5-Workshop/5.7-Cost-and-security/billing.png) -->

#### Security

| Principle | How it is applied |
|---|---|
| Least privilege | The Lambda role can only write logs to its own log group, write to `raw/air_quality/*`, and read/write exactly one file, `data/dashboard.json`. The Scheduler role can only invoke this one function. |
| No hard-coded credentials | Lambda uses an IAM role; the CLI uses a profile with short-term credentials. No keys in the code or the repository. |
| Private S3 | **Block Public Access**, **SSE-S3** encryption, `BucketOwnerEnforced`, and a bucket policy that **denies every non-TLS request**. |
| Website through CloudFront | Only CloudFront (through **OAC**, signing every request) can read the web bucket. HTTPS only. |
| Security headers | CloudFront adds a strict **Content-Security-Policy** (`default-src 'self'`), HSTS, `X-Content-Type-Options`, `X-Frame-Options` and `Referrer-Policy`. The site loads no external scripts, fonts or data. |
| Cost guardrails | AWS Budget alerts, a 10 MiB per-query limit in the Athena workgroup, 14-day log retention, Athena results deleted after 7 days. |

#### AWS Well-Architected mapping

| Pillar | In this workshop |
|---|---|
| Operational Excellence | All infrastructure as code (SAM), an operations dashboard and alarms; scripts automate deploy, data loading and cleanup. |
| Security | As above: least-privilege IAM, private buckets, encryption, TLS, CSP. |
| Reliability | API calls have a timeout and a retry; one failed city does not break the run; whole days are rewritten so missing data heals itself; the `heartbeat` alarm detects a stopped pipeline. |
| Performance Efficiency | Arm64 Lambda; the 34 locations are fetched in parallel batches of 8; the static site is cached at the edge; Athena reads only the partitions it needs. |
| Cost Optimization | Pay-per-use serverless with no 24/7 server; Athena scan limit; lifecycle rules for logs and query results. |
| Sustainability | Lambda runs on schedule, CloudFront serves cached assets, and Athena reads the partitions needed for each query. |
