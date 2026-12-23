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

#### Seven days of measured costs

AWS Cost Explorer recorded **USD 0.06514** of account-wide usage before credits for 15–21 December 2026 inclusive (UTC). Credits offset usage, leaving **USD 0.00** rounded to cents. AWS marks all seven days as estimated. These are seven complete UTC days beginning 9 hours 55 minutes after the first scheduled run.

Prorating the USD 7.19 estimate evenly gives about USD 1.68 for seven days. That estimate assumes list prices, one stack and a historical load. The observed period includes all account services and regions, including QA activity, and excludes the initial load day. These different scopes prevent attributing savings to the stack. On 23 December, AWS Budgets reported month-to-date usage of USD 0.184 before credits and tax against a USD 10 budget.

[Cost Explorer · JSON](/images/5-Workshop/billing-2026-12-23.json)

![AWS Cost Explorer · 15–21 Dec 2026 · USD](/images/5-Workshop/5.7-Cost-and-security/billing.png)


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
