# Data contract

Any change here must be applied to the Lambda (`src/ingest/`), the tests, the Athena table (`template.yaml`) and the web UI (`web/assets/app.js`) together.

## 1. Raw data lake (S3 data bucket)

Key: `raw/air_quality/city=<city>/dt=<YYYY-MM-DD>/data.jsonl` — one file per city per Vietnam-local day, one JSON object per line, at most 24 lines. Files are overwritten as a whole (idempotent).

| Field | Type | Notes |
|---|---|---|
| `city` | string | `hcm`, `hanoi`, `danang`, `cantho`, `haiphong` (also the partition key) |
| `city_name` | string | English name |
| `lat`, `lon` | number | |
| `ts_local` | string | `YYYY-MM-DDTHH:MM`, Vietnam time (UTC+7) |
| `ts_utc` | string | ISO 8601 UTC |
| `local_hour` | int | 0–23 |
| `pm2_5`, `pm10`, `carbon_monoxide`, `nitrogen_dioxide`, `sulphur_dioxide`, `ozone` | number \| null | µg/m³ |
| `us_aqi` | number \| null | US EPA AQI |
| `source` | string | `open-meteo-cams` |
| `ingested_at` | string | ISO 8601 UTC of the run |

Write rules (hourly run): yesterday is written only with 24 hours; today only with at least `current hour + 1 − 2` hours. Invalid responses (negative/non-numeric values, length mismatch) are never written.

## 2. Public dashboard (S3 web bucket)

Key: `data/dashboard.json`, `Content-Type: application/json`, `Cache-Control: public, max-age=300`. Written once per hourly run with a single PUT.

```json
{
  "schemaVersion": 1,
  "generatedAt": "ISO UTC",
  "source": "Open-Meteo Air Quality API (CAMS model data)",
  "windowDays": 7,
  "cities": [
    {
      "city": "hanoi", "name": "Hà Nội", "nameEn": "Hanoi",
      "stale": false,
      "updatedAt": "ISO UTC | null",
      "latest": { "tsLocal": "...", "tsUtc": "...", "usAqi": 120, "category": "usg", "pm2_5": 53.7, "pm10": 70.1 } ,
      "series": [{ "t": "YYYY-MM-DDTHH:MM", "usAqi": 95, "pm2_5": 30.2 }],
      "hourlyAvgPm25": [24 × number|null],
      "avgPm25": 44.9,
      "daysOverWho24h": 6
    }
  ]
}
```

- `cities` always has the 5 cities in fixed order.
- `stale: true` — the city failed in the latest run; its previous entry is kept. A city that never had data has `latest: null`.
- `category`: `good` (0–50), `moderate` (51–100), `usg` (101–150), `unhealthy` (151–200), `very_unhealthy` (201–300), `hazardous` (301+).
- `series`: last ≤168 hourly points.
- `daysOverWho24h`: days with ≥18 hourly values whose mean PM2.5 > 15 µg/m³ (WHO 2021 24-hour guideline).
- A reader must treat `schemaVersion !== 1` as unsupported.

## 3. CloudWatch metrics (namespace `AQIPipeline`, Embedded Metric Format)

| Metric | Dimensions | Timestamp | Meaning |
|---|---|---|---|
| `USAQI` | `City` | data hour | Latest US AQI per city |
| `CitiesFailed` | none | run time | Cities that failed in this run (0–5) |
| `DataAgeMinutes` | none | run time | Age of the oldest city's latest data point |
