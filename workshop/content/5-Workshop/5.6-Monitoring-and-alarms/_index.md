---
title : "Monitoring and alarms"
date : 2026-12-04
weight : 6
chapter : false
pre : " <b> 5.6. </b> "
---

#### 1. Logs

Open **CloudWatch → Log groups → `/aws/lambda/aqi-pipeline-ingest`**. To check a scheduled run, find `run_completed` and read the successful location count, failure count, and files written. The 12:05 run on 17 December, Vietnam time, wrote 68 files across all 34 locations. To investigate a missing location, filter `city_failed` by its location ID. Logs are retained for 14 days.

![One hourly run_completed log excerpt](/images/5-Workshop/5.6-Monitoring-and-alarms/logs.png)

#### 2. Metrics (Embedded Metric Format)

Lambda writes one JSON line in **Embedded Metric Format (EMF)**. CloudWatch extracts the metrics from that line. This uses the Lambda role's existing log permissions.

| Metric (namespace `AQIPipeline`) | Meaning |
|---|---|
| `USAQI` (dimension `City`) | AQI of the 5 major cities (Ho Chi Minh City, Hanoi, Da Nang, Can Tho, Hai Phong), stamped with the hour of the data |
| `CitiesFailed` | Number of cities that failed in the run |
| `DataAgeMinutes` | Minutes between the newest data hour and now |

![City dimension values for the CloudWatch USAQI metric](/images/5-Workshop/5.6-Monitoring-and-alarms/metrics.png)

#### 3. Operations dashboard

Open `OpsDashboardUrl` (CloudWatch dashboard **`aqi-pipeline-ops`**). It shows the hourly maximum AQI of the 5 major cities, alarm states, Lambda invocations and errors, pipeline health (failed cities, data freshness) and recent error logs.

![CloudWatch dashboard widgets from AWS CLI](/images/5-Workshop/5.6-Monitoring-and-alarms/ops-dashboard.png)

#### 4. Alarms

| Alarm | Goes to ALARM when |
|---|---|
| `aqi-pipeline-aqi-high-<city>` (×5) | Maximum AQI is above `AqiThreshold` (default 150) for 2 hours in a row |
| `aqi-pipeline-lambda-errors` | The Lambda function errors |
| `aqi-pipeline-cities-failed` | At least one city failed to load |
| `aqi-pipeline-heartbeat` | `DataAgeMinutes > 180` in all nine 15-minute periods, with `FILL(age, 181)` supplying 181 for empty periods |

The `heartbeat` alarm treats **missing data as a problem**: if the pipeline stops, there are no metrics, and "no data" does not mean "clean air".

{{% notice info %}}
The original AWS QA test reached `ALARM` after about **4 hours 1 minute**. In the 17 December 2026 retest, the revised alarm in Sydney reached `ALARM` after **2 hours 15 minutes 17 seconds**, returned to `OK` about **26 seconds** after the recovery point, and was deleted. CloudFormation completed the production update at **23:13 on 17 December**, Vietnam time. After the **00:05 run on 18 December**, Heartbeat was `OK` with the nine-of-nine rule, logs showed all 34 locations, and CloudFront served the new snapshot. [T11 QA evidence](https://github.com/thiujt/AWS-Project/blob/78f9ad33ec5faa0a18e9be41a037be910e935b5c/air-quality-pipeline/docs/phase-6-7-evidence/qa-t11-retest-2026-12-17.json) · [Production verification](/images/5-Workshop/heartbeat-production-2026-12-17.json)
{{% /notice %}}

Every alarm emails you through SNS both when it goes to **ALARM** and when it returns to **OK**.

![Eight CloudWatch alarm states from AWS CLI](/images/5-Workshop/5.6-Monitoring-and-alarms/alarms.png)

#### 5. Test an alert

To test email delivery, use an alarm in a stack approved for the test and set `TEST_ALARM_NAME` to that alarm's name.

```bash
aws cloudwatch set-alarm-state --alarm-name "$TEST_ALARM_NAME" \
  --state-value ALARM --state-reason "Workshop test" \
  --profile fcaj-workshop --region ap-southeast-2
```

After CloudWatch reevaluates the alarm, compare **Alarm history** with the emails received. On 15 December, the team simulated a state change on the Hanoi AQI alarm and confirmed receipt of both the `ALARM` and `OK` emails (T12). [CloudWatch → SNS test results](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026)

The figure uses the recorded state changes and the recipient's confirmation. The public evidence omits the email address.

![Alarm test history and recipient confirmation for both emails](/images/5-Workshop/5.6-Monitoring-and-alarms/alarm-email.png)

To measure Heartbeat timing (T11), the team used a QA alarm and a separate metric with SNS actions disabled. After sending the first healthy metric point, the team waited for `ALARM`, sent a new point to verify `OK`, and deleted the temporary alarm. The production Scheduler ran throughout the test.

#### Hourly verification

From 14 December at 21:05 to 23 December at 22:05 Vietnam time, all 218 scheduled slots had a completed run within five minutes, with 34 successful locations, zero failures and 68 files written. All 168 slots in the first week passed. [CloudWatch · JSON](/images/5-Workshop/runs-2026-12-23.json)

![CloudWatch Logs](/images/5-Workshop/weekly.png)
#### Validation and troubleshooting

| Scenario | Observed result | Evidence |
|---|---|---|
| Repeat an hourly run | Both runs write the expected keys for each location and date. Q7 checks the unique hourly records. | T01–T02, Q7 |
| All 34 source requests fail | The QA Lambda returned an error, the snapshot retained its ETag, and the error alarm invoked SNS. | T03 on the QA stack |
| Scheduled data is missing | The original Heartbeat fired after about 4 hours and 1 minute. The new rule fired after 2 hours, 15 minutes and 17 seconds on the isolated retest and returned to `OK` about 26 seconds after the recovery point. | Initial T11 and retest |
| Web and buckets | The dashboard returned 200 through CloudFront. Both buckets returned 403 to direct anonymous probes. | T14–T16 and the 23 December checks |
| Invalid data or a network failure | The dashboard displayed the matching state and recovered when the reader retried. | T19 in Chrome with simulated responses |

After the late alarm, the team inspected CloudWatch state history and metric data points, then exercised the new rule in QA. The rule fills missing values with `FILL(age, 181)` and checks nine 15-minute periods against a threshold of 180. A filled value of 181 is a sentinel for a missing sample. The timing test disabled email actions. The recipient confirmed both test emails, `ALARM` and `OK`, in T12. [Test matrix and Phase 7 evidence](https://github.com/thiujt/AWS-Project/blob/dc65bc7/air-quality-pipeline/docs/PHASE-6-7-CHECKLIST.md)
