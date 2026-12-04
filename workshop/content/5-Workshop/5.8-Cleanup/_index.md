---
title : "Clean up"
date : 2026-12-04
weight : 8
chapter : false
pre : " <b> 5.8. </b> "
---

Congratulations on finishing the workshop! You built a complete serverless data pipeline: automatic hourly ingest, an S3 data lake, Athena analysis, a public dashboard on CloudFront, and alerts through CloudWatch + SNS.

#### Delete every resource

```bash
node scripts/cleanup.mjs
```

The script asks you to **type the stack name** to confirm, then runs 4 steps:

1. Stops the Lambda function (reserved concurrency = 0) so no run writes new data.
2. Empties both S3 buckets (CloudFormation cannot delete a bucket that still has objects).
3. Deletes the `aqi-pipeline` stack and waits until it is gone. CloudFront takes about **5–15 minutes**.
4. Checks that the stack has been deleted.

![cleanup output](/images/5-Workshop/5.8-Cleanup/cleanup.png)

#### Double-check in the console

+ **CloudFormation:** no `aqi-pipeline` stack left (check the **Deleted** filter).
+ **S3:** the stack's two buckets are gone.
+ **CloudFront:** the workshop distribution is gone.
+ **CloudWatch:** no `aqi-pipeline-*` alarms and no `aqi-pipeline-ops` dashboard.
+ **SAM artifacts:** if you no longer use SAM, delete the `aws-sam-cli-managed-default` stack (and its artifacts bucket) that `sam deploy` created.

![Stack deleted](/images/5-Workshop/5.8-Cleanup/stack-deleted.png)

#### After 24–48 hours

Open **Billing → Bills** to make sure no more charges appear. If you no longer need it, delete the AWS Budget `fcaj-workshop-monthly`.
