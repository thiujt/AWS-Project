---
title : "Monitoring and alarms"
date : 2026-12-04
weight : 6
chapter : false
pre : " <b> 5.6. </b> "
---

#### 1. Logs

Open **CloudWatch → Log groups → `/aws/lambda/aqi-pipeline-ingest`** (14-day retention). Lambda writes structured JSON logs: one `city_ingested` event per city (records, files written, duration) or `city_failed` (with the error), and one `run_completed` summary at the end of each run.

![CloudWatch Logs](/images/5-Workshop/5.6-Monitoring-and-alarms/logs.png)

#### 2. Metrics (Embedded Metric Format)

Lambda does not call the `PutMetricData` API. Instead it prints one JSON line in **Embedded Metric Format**, and CloudWatch turns it into metrics automatically. This is cheaper, faster and needs no extra IAM permission.

| Metric (namespace `AQIPipeline`) | Meaning |
|---|---|
| `USAQI` (dimension `City`) | AQI of the 5 major cities (Ho Chi Minh City, Hanoi, Da Nang, Can Tho, Hai Phong), stamped with the hour of the data |
| `CitiesFailed` | Number of cities that failed in the run |
| `DataAgeMinutes` | Minutes between the newest data hour and now |

![Metrics in CloudWatch](/images/5-Workshop/5.6-Monitoring-and-alarms/metrics.png)

#### 3. Operations dashboard

Open `OpsDashboardUrl` (CloudWatch dashboard **`aqi-pipeline-ops`**). It shows the hourly maximum AQI of the 5 major cities, alarm states, Lambda invocations and errors, pipeline health (failed cities, data freshness) and recent error logs.

![CloudWatch dashboard](/images/5-Workshop/5.6-Monitoring-and-alarms/ops-dashboard.png)

#### 4. Alarms

| Alarm | Goes to ALARM when |
|---|---|
| `aqi-pipeline-aqi-high-<city>` (×5) | Maximum AQI is above `AqiThreshold` (default 150) for 2 hours in a row |
| `aqi-pipeline-lambda-errors` | The Lambda function errors |
| `aqi-pipeline-cities-failed` | At least one city failed to load |
| `aqi-pipeline-heartbeat` | For 2 h 15 min no run has reported data newer than 3 hours, i.e. two hourly runs in a row were missed |

The `heartbeat` alarm treats **missing data as a problem**: if the pipeline stops, there are no metrics, and "no data" does not mean "clean air".

{{% notice info %}}
**What we learned:** our first version used two 1-hour periods with `TreatMissingData: breaching`, but in a real test the alarm fired only after about **4 hours**. When data points are missing, CloudWatch looks further back than the evaluation periods and reuses older healthy points. The current version uses the metric math expression `FILL(age, 181)` to put a value above the threshold (180) into every empty 15-minute period, and needs 9 periods in a row. One missed run does not raise the alarm; two do.
{{% /notice %}}

Every alarm emails you through SNS both when it goes to **ALARM** and when it returns to **OK**.

![Alarm list](/images/5-Workshop/5.6-Monitoring-and-alarms/alarms.png)

#### 5. Test an alert

**Quick way (state simulation only):** force one alarm into ALARM to check the email.

```bash
aws cloudwatch set-alarm-state --alarm-name aqi-pipeline-aqi-high-hanoi \
  --state-value ALARM --state-reason "Workshop test" \
  --profile fcaj-workshop --region ap-southeast-2
```

Within seconds you receive the email "ALARM: aqi-pipeline-aqi-high-hanoi". At the next evaluation the alarm returns to the state that matches the real data.

![Alarm email](/images/5-Workshop/5.6-Monitoring-and-alarms/alarm-email.png)

**Real way (pipeline stopped):** turn off the schedule and wait. About 2 h 15 min after the last run, the `heartbeat` alarm goes to ALARM.

```bash
sam deploy --parameter-overrides AlertEmail=<email> ScheduleState=DISABLED
```

When you are done, deploy again with `ScheduleState=ENABLED` to turn the schedule back on.
