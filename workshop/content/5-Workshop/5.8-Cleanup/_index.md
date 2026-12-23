---
title : "Clean up"
date : 2026-12-04
weight : 8
chapter : false
pre : " <b> 5.8. </b> "
---

Follow this procedure after capturing the demo evidence and getting the team's approval to remove the stack. Evidence from cleaning up the production stack will be added after that work takes place.

#### Delete every resource

```bash
node scripts/cleanup.mjs --stack aqi-pipeline --profile fcaj-workshop --region ap-southeast-2
```

The script asks you to **type the stack name** to confirm, then runs 4 steps:

1. Stops the Lambda function (reserved concurrency = 0) so no run writes new data.
2. Empties both S3 buckets (CloudFormation cannot delete a bucket that still has objects).
3. Deletes the `aqi-pipeline` stack and waits until it is gone. CloudFront takes about **5–15 minutes**.
4. Checks that the stack has been deleted.

<!-- ![cleanup output](/images/5-Workshop/5.8-Cleanup/cleanup.png) -->

#### Double-check in the console

+ **CloudFormation:** no `aqi-pipeline` stack left (check the **Deleted** filter).
+ **S3:** the stack's two buckets are gone.
+ **CloudFront:** the workshop distribution is gone.
+ **CloudWatch:** no `aqi-pipeline-*` alarms and no `aqi-pipeline-ops` dashboard.
+ **SAM artifacts:** check whether `aws-sam-cli-managed-default` and its artifacts bucket are shared before proposing a separate cleanup.

<!-- ![Stack deleted](/images/5-Workshop/5.8-Cleanup/stack-deleted.png) -->

#### After 24–48 hours

Review **Billing → Bills** after 24–48 hours and save the result. Retain the `fcaj-workshop-monthly` Budget and the account Spend Limit defined for the project. [Cleanup checklist](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md#4-rollback-và-cleanup-khi-có-phê-duyệt)

#### QA cleanup

On 15 December CloudFormation deleted 26 test resources. No QA buckets or alarms remained. The main stack still serves the demo. Keep the Budget and Spend Limit in place.

![QA DELETE_COMPLETE](/images/5-Workshop/cleanup-qa.png)
