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

![STS identity check with account masked](/images/5-Workshop/5.2-Prerequisite/sts-identity.png)

{{% notice warning %}}
Never screenshot or commit access keys, secret keys, `.pem` files, `.env` or `samconfig.toml`. Hide your AWS Account ID in screenshots for the report.
{{% /notice %}}

#### Set a budget before deploying

Create an **AWS Budget** so you get an email if spending goes above plan. The team uses `fcaj-workshop-monthly` at **$10/month**, with actual-cost alerts at **$5** and **$10**. The recipient email was verified during Phase 0. [Phase 0 evidence](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-0.md)

![Budget limit and alert thresholds from AWS CLI](/images/5-Workshop/5.2-Prerequisite/budget.png)

#### Get the code and test it locally

```bash
git clone https://github.com/thiujt/AWS-Project.git
cd AWS-Project
git switch --detach 3dfdf473d3728d2fa2eef5a76efce1af14a28129
cd air-quality-pipeline
npm test
```

The suite runs locally. All **51 tests passed** on the deployed revision, covering the 34-location catalog, per-location failure handling and the `dashboard.json` contract. [Test evidence](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026)

![npm test summary](/images/5-Workshop/5.2-Prerequisite/npm-test.png)

Preview the dashboard with real data before using AWS:

```bash
node scripts/dev-server.mjs --live
```

Open `http://localhost:5173`. With `--live`, the preview fetches Open-Meteo data and uses the same code as Lambda to build `dashboard.json`.

![Dashboard running locally with 34 locations at 12:09 on 17 December](/images/5-Workshop/5.2-Prerequisite/local-dashboard.png)

All 34 locations had fresh data in the local run on 17 December. [Section 5.4](../5.4-Publish-and-load-data/) records the CloudFront check.
