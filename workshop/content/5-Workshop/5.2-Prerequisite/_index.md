---
title : "Prerequisites"
date : 2026-12-04
weight : 2
chapter : false
pre : " <b> 5.2. </b> "
---

#### Tools

| Tool | Version | Check |
|---|---|---|
| Git | any | `git --version` |
| Node.js | 22 or later | `node --version` |
| AWS CLI | v2 | `aws --version` |
| AWS SAM CLI | 1.x | `sam --version` |

The commands in this workshop run in **Git Bash** (Windows) or a macOS/Linux terminal.

#### AWS account

1. Sign in to AWS with an account that uses **MFA**. Do not use the root user.
2. Set up a CLI profile with short-term credentials. This workshop uses the profile `fcaj-workshop` and the Region **Asia Pacific (Sydney) `ap-southeast-2`**.
3. Check that you are in the right account and Region:

```bash
aws sts get-caller-identity --profile fcaj-workshop --region ap-southeast-2
```

![sts get-caller-identity output](/images/5-Workshop/5.2-Prerequisite/sts-identity.png)

{{% notice warning %}}
Never screenshot or commit access keys, secret keys, `.pem` files, `.env` or `samconfig.toml`. Hide your AWS Account ID in screenshots for the report.
{{% /notice %}}

#### Set a budget before deploying

Create an **AWS Budget** so you get an email if spending goes above plan. The team uses the budget `fcaj-workshop-monthly` with a **$10/month** limit and two actual-cost alerts at **$5** and **$10**.

![AWS Budget](/images/5-Workshop/5.2-Prerequisite/budget.png)

#### Get the code and test it locally

```bash
git clone https://github.com/thiujt/AWS-Project.git
cd AWS-Project/air-quality-pipeline
npm test
```

The test suite runs fully offline (no AWS, no Internet) and every test must **pass**.

![npm test output](/images/5-Workshop/5.2-Prerequisite/npm-test.png)

Preview the dashboard with real data before using AWS:

```bash
node scripts/dev-server.mjs --live
```

Open `http://localhost:5173`. This server fetches data straight from Open-Meteo and builds `dashboard.json` exactly like the Lambda function does.

![Dashboard running locally](/images/5-Workshop/5.2-Prerequisite/local-dashboard.png)
