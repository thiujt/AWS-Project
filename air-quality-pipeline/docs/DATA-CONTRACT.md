# Data contract

The public dashboard schema is version **1**. The nationwide extension keeps the Phase 1 field types, existing city keys and S3 prefixes. See [Phase 1 verification](PHASE-1.md) and [Vietnam coverage](VIETNAM-COVERAGE.md).

## 1. Raw data lake (S3 data bucket)

`raw/air_quality/city=<city>/dt=<YYYY-MM-DD>/data.jsonl` stores one file per city per Vietnam-local day. Each line is one JSON object and a complete day has 24 distinct hourly records. The object uses `application/x-ndjson`. An overwrite replaces the object at the same key.

| Field | Type | Notes |
|---|---|---|
| `city` | string | Location ID from the [catalog](../src/ingest/locations.json), also the partition key |
| `city_name` | string | English province or city label |
| `lat`, `lon` | number | Representative point coordinates in WGS84 |
| `ts_local` | string | `YYYY-MM-DDTHH:00`, Vietnam time (UTC+7) |
| `ts_utc` | string | ISO 8601 UTC |
| `local_hour` | int | 0–23 |
| `pm2_5`, `pm10`, `carbon_monoxide`, `nitrogen_dioxide`, `sulphur_dioxide`, `ozone` | number \| null | µg/m³ |
| `us_aqi` | number \| null | US EPA AQI |
| `source` | string | `open-meteo-cams` |
| `ingested_at` | string | ISO 8601 UTC of the run |

The Lambda drops times after the run's cutoff and rows with every measurement null. Invalid dates, off-hour timestamps and duplicate timestamps through the cutoff reject that city's input, as do invalid array shapes or invalid measurements in retained rows. The hourly run writes yesterday when all 24 distinct hours are available, and today when at least `max(1, current local hour + 1 − 2)` rows are available. Backfill validates that every requested day has all 24 hours before writing that city's partitions. A failed backfill PUT stops that city's queued writes and waits for its in-flight requests. Successfully written partitions remain at the same keys for a retry. Individual measurements may still be null. Athena Q7 checks distinct timestamps in stored rows.

Athena uses `city` and `dt` as `string` partition keys. `dt` comes from the S3 prefix and is absent from the JSON row. Glue projects the 34 location IDs and daily partitions from the default `2025-01-01` through `NOW+1DAYS`. Filter by location and date for historical queries to reduce empty partition requests. The table reads the remaining JSON fields using OpenX JsonSerDe. The Athena workgroup forces output to `athena-results/`, which expires after seven days.

## 2. Public dashboard (S3 web bucket)

`data/dashboard.json` is written with a single PUT on a successful or partially successful hourly run. It uses `application/json; charset=utf-8` and `Cache-Control: public, max-age=300`. The backfill path writes only raw data, and an all-city failure leaves the previous dashboard in S3.

| Root field | Contract |
|---|---|
| `schemaVersion`, `windowDays` | `1`, `7` |
| `generatedAt` | ISO 8601 UTC timestamp of the run that produced the document |
| `source` | `Open-Meteo Air Quality API (CAMS model data)` |
| `cities` | One entry per catalog location, starting with the five original IDs in their original order. The web reader also accepts older v1 snapshots with a subset of locations. |

| City field | Contract |
|---|---|
| `city`, `name`, `nameEn` | Location ID, Vietnamese label and English label |
| `stale`, `updatedAt` | Boolean and ISO 8601 UTC timestamp, respectively. A city that failed keeps its previous values and is marked stale. `updatedAt` is null for an unavailable city with no previous data. |
| `latest` | Most recent row in the series with numeric AQI, or null. Its fields are `tsLocal`, `tsUtc`, integer `usAqi`, `category`, nullable `pm2_5` and nullable `pm10`. |
| `series` | Up to the last 168 records, sorted by local time. Each point has `t` (Vietnam local timestamp), `usAqi` (integer or null) and `pm2_5` (number or null). Missing hours are allowed. |
| `hourlyAvgPm25`, `avgPm25` | 24 hourly averages indexed by local hour and one overall mean. Values are numbers or null when unavailable. |
| `daysOverWho24h` | Number of Vietnam-local days with at least 18 hourly PM2.5 values whose arithmetic mean exceeds 15 µg/m³. Null for an unavailable city with no previous data. |

Categories are `good` (0–50), `moderate` (51–100), `usg` (101–150), `unhealthy` (151–200), `very_unhealthy` (201–300) and `hazardous` (301+). The writer rounds AQI to an integer for the web. A reader rejects an unsupported `schemaVersion`. The web page derives its two-hour banner from `generatedAt` and uses each city's `stale` flag for its badge. [Dashboard fixture](../web/dev-fixtures/dashboard.json) · [Contract tests](../tests/contract.test.mjs)

## 3. CloudWatch metrics (namespace `AQIPipeline`, Embedded Metric Format)

| Metric | Dimensions | Timestamp | Meaning |
|---|---|---|---|
| `USAQI` | `City` | data hour | Latest US AQI for the five locations with existing alarms (`hcm`, `hanoi`, `danang`, `cantho`, `haiphong`) |
| `CitiesFailed` | none | run time | Locations that failed in this run (0–34) |
| `DataAgeMinutes` | none | run time | Age of the oldest latest data point in the last successfully published dashboard. Omitted when no valid timestamp is available. |
