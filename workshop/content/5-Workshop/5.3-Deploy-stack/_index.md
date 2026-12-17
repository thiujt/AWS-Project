---
title : "Deploy the infrastructure with AWS SAM"
date : 2026-12-04
weight : 3
chapter : false
pre : " <b> 5.3. </b> "
---

All infrastructure lives in one file, `template.yaml` (AWS SAM). A single `sam deploy` creates everything: 2 S3 buckets, the Lambda function and its IAM role, the EventBridge Scheduler schedule, the Glue database and table, the Athena workgroup, the CloudFront distribution, the SNS topic, 8 CloudWatch alarms and 1 CloudWatch dashboard.

#### 1. Create the deployment config

```bash
cd air-quality-pipeline
cp samconfig.toml.example samconfig.toml
```

Open `samconfig.toml` and replace `you@example.com` with the email that should receive alerts. This file is in `.gitignore`, so it is never committed.

| Parameter | Default | Meaning |
|---|---|---|
| `AlertEmail` | (required) | Email that receives SNS alerts |
| `AqiThreshold` | `150` | US AQI threshold for each city's "AQI high" alarm |
| `ScheduleState` | `ENABLED` | Turns the hourly schedule on or off |
| `GlueDatabaseName` | `aqi_db` | Glue Data Catalog database name |
| `ProjectionStartDate` | `2025-01-01` | Earliest date Athena looks for partitions |

#### 2. Validate and build

```bash
sam validate --lint --profile fcaj-workshop --region ap-southeast-2
sam build --profile fcaj-workshop --region ap-southeast-2
```

<!-- ![sam validate and sam build](/images/5-Workshop/5.3-Deploy-stack/sam-build.png) -->

#### 3. Review the change set and deploy

**Gate A** approves preparing the artifacts and creating the change set. After approval, run:

```bash
sam deploy --no-execute-changeset --profile fcaj-workshop --region ap-southeast-2
```

Check the stack, Region, parameters and the resources to add, replace or delete. **Gate B** approves execution of the specific change set reviewed. In the team's deployment on 14 December 2026, the change set added 26 resources, with zero deletions and zero replacements. The project owner approved each step separately. [Deployment procedure and results](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md)

<!-- ![Change set](/images/5-Workshop/5.3-Deploy-stack/changeset.png) -->

{{% notice note %}}
The first deployment takes about **5–15 minutes**, mostly waiting for the CloudFront distribution.
{{% /notice %}}

After Gate B, open **CloudFormation → Change sets**, select the approved change set and choose **Execute change set**. When the stack completes, open **Outputs** and note `WebsiteUrl`, `IngestFunctionName` and `OpsDashboardUrl`.

<!-- ![Stack outputs](/images/5-Workshop/5.3-Deploy-stack/outputs.png) -->

#### 4. Check in the console

Open **CloudFormation → Stacks → `aqi-pipeline`**: the status must be `CREATE_COMPLETE`, and the **Resources** tab lists every resource.

<!-- ![Stack in CloudFormation](/images/5-Workshop/5.3-Deploy-stack/cloudformation.png) -->

#### 5. Confirm the SNS email

AWS sends an **"AWS Notification - Subscription Confirmation"** email to `AlertEmail`. Open it and click **Confirm subscription**. If you skip this, the alarms still work but you will not receive any email.

<!-- ![SNS subscription confirmed](/images/5-Workshop/5.3-Deploy-stack/sns-confirm.png) -->
