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
sam validate --lint
sam build
```

![sam validate and sam build](/images/5-Workshop/5.3-Deploy-stack/sam-build.png)

#### 3. Deploy

```bash
sam deploy
```

SAM shows the list of resources it will create (the change set). Review it, then type `y` to confirm.

![Change set](/images/5-Workshop/5.3-Deploy-stack/changeset.png)

{{% notice note %}}
The first deployment takes about **5–15 minutes**, mostly waiting for the CloudFront distribution.
{{% /notice %}}

When it finishes, SAM prints the stack **Outputs**. Note `WebsiteUrl`, `IngestFunctionName` and `OpsDashboardUrl`.

![Stack outputs](/images/5-Workshop/5.3-Deploy-stack/outputs.png)

#### 4. Check in the console

Open **CloudFormation → Stacks → `aqi-pipeline`**: the status must be `CREATE_COMPLETE`, and the **Resources** tab lists every resource.

![Stack in CloudFormation](/images/5-Workshop/5.3-Deploy-stack/cloudformation.png)

#### 5. Confirm the SNS email

AWS sends an **"AWS Notification - Subscription Confirmation"** email to `AlertEmail`. Open it and click **Confirm subscription**. If you skip this, the alarms still work but you will not receive any email.

![SNS subscription confirmed](/images/5-Workshop/5.3-Deploy-stack/sns-confirm.png)
