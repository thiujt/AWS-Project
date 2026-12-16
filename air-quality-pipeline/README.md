# Vietnam Air Quality Data Pipeline & Public Dashboard

This FCAJ workshop project uses AWS Lambda for hourly air-quality ingest, S3 and Athena for storage and analysis, CloudFront for the dashboard, and CloudWatch/SNS for monitoring. See the [34 representative points](docs/VIETNAM-COVERAGE.md) and [Sydney cost scenario](docs/COST.md#kịch-bản-mở-rộng-34-điểm-đại-diện).

```
EventBridge Scheduler (hourly) → Lambda (Node.js 22) → S3 data lake ─→ Athena (SQL)
                                      │
                                      ├→ S3 web bucket (data/dashboard.json) ← CloudFront (HTTPS, OAC) ← users
                                      └→ CloudWatch Logs/Metrics (EMF) → Alarms → SNS email
```

Data: [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) (CAMS model data, non-commercial use, no API key).

Current milestone **Phase 2 — READY FOR DEPLOYMENT REVIEW**. See the [Phase 2 report](docs/PHASE-2.md), [deployment checklist](docs/PHASE-2-CHECKLIST.md), and [team status](PROJECT-STATUS.md).

For onboarding and review, see [PROJECT-STATUS](PROJECT-STATUS.md), [TASK-BOARD](docs/TASK-BOARD.md), and [Start Here for Team Members](../README.md#start-here-for-team-members).

## Repository layout

| Path | Content |
|---|---|
| `src/ingest/` | Lambda: `hourly` and `backfill` modes |
| `tests/` | Unit/integration tests (`node:test`, no network) |
| `template.yaml` | AWS SAM: all infrastructure |
| `athena/queries/` | Analysis queries Q1–Q7 |
| `web/` | Static dashboard (HTML/CSS/JS + vendored Chart.js) |
| `scripts/` | `deploy-web`, `backfill`, `cleanup`, `dev-server` |
| `docs/` | Data contract and other documentation |

## Prerequisites

- AWS project access with MFA and temporary credentials
- AWS CLI v2, AWS SAM CLI, Node.js 22+, Git
- AWS project **Try Catch Finally**, profile `fcaj-workshop`, Region `ap-southeast-2` (Sydney)

```bash
aws configure list-profiles
aws sts get-caller-identity --profile fcaj-workshop --region ap-southeast-2
```

Review the [Phase 0 report](docs/PHASE-0.md) and [cost estimate](docs/COST.md). Deployment requires a verified budget, verified permissions and owner approval.

## Test locally (no AWS needed)

```bash
npm test                              # or: node --test "tests/**/*.test.mjs"
node scripts/dev-server.mjs --live    # http://localhost:5173 with real API data
```

Run `node tests/live-open-meteo.mjs` for the Phase 1 curl check. It queries Open-Meteo and processes the responses in memory. The regular test suite runs offline. [Phase 1 evidence](docs/PHASE-1.md) · [Data contract v1](docs/DATA-CONTRACT.md) · [Architecture reference](docs/ARCHITECTURE.md)

## Deploy

```bash
sam validate --lint --profile fcaj-workshop --region ap-southeast-2
sam build --profile fcaj-workshop --region ap-southeast-2
sam deploy --guided --profile fcaj-workshop --region ap-southeast-2
```

For guided deployment, use stack name `aqi-pipeline` and the email address confirmed for pipeline alerts.

1. Open the email from AWS Notifications and click **Confirm subscription**.
2. Upload the website with `node scripts/deploy-web.mjs --profile fcaj-workshop --region ap-southeast-2`.
3. Load about 90 days of history with `node scripts/backfill.mjs --profile fcaj-workshop --region ap-southeast-2`. Re-running is safe.
4. Open the `WebsiteUrl` output (printed by `sam deploy` and `deploy-web`).

The first hourly run happens at minute 5 of the next hour. To run it now:

```bash
aws lambda invoke --profile fcaj-workshop --region ap-southeast-2 --function-name aqi-pipeline-ingest --cli-binary-format raw-in-base64-out \
  --payload '{"mode":"hourly"}' out.json && cat out.json
```

## Query with Athena

Athena console → workgroup **aqi-pipeline-wg** → database **aqi_db** → paste a query from `athena/queries/`.

## Simulate failures (testing)

| Scenario | How |
|---|---|
| Pipeline stopped (heartbeat alarm) | `sam deploy --profile fcaj-workshop --region ap-southeast-2 --parameter-overrides ScheduleState=DISABLED ...`, ALARM ~2 h 15 min after the last run |
| API down (errors alarm) | Set Lambda env `API_BASE_URL=https://invalid.example.invalid` and invoke |
| Pollution alarm without real high AQI | `aws cloudwatch set-alarm-state --profile fcaj-workshop --region ap-southeast-2 --alarm-name aqi-pipeline-aqi-high-hanoi --state-value ALARM --state-reason "test"` (state simulation only) |

## Clean up

```bash
node scripts/cleanup.mjs --profile fcaj-workshop --region ap-southeast-2
```

Stops the Lambda, empties both buckets, deletes the stack (CloudFront takes 5–15 min) and verifies. Afterwards delete the AWS Budget if unused and check Billing after 24–48 h.
