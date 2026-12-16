# VIETNAM AIR QUALITY DATA PIPELINE & PUBLIC DASHBOARD
## MASTER PROJECT PLAN — FCAJ WORKSHOP

**Tên đầy đủ:** Serverless Air Quality Data Pipeline, Analytics & Public Web Dashboard on AWS
**Phiên bản:** 2.2 — Node.js + sửa theo Codex plan review (04/12/2026)
**Ngày lập:** 02/12/2026
**Trạng thái:** **Phase 0 đạt các hạng mục nghiệm thu và chờ phê duyệt triển khai.** Đã xác minh STS, mô phỏng quyền IAM, đăng ký MFA, Budget, email cảnh báo và bản lưu Calculator Sydney. Xem [báo cáo Phase 0](air-quality-pipeline/docs/PHASE-0.md).

**Phase 1: PARTIAL.** Đã kiểm thử curl, chốt hợp đồng dữ liệu và đối chiếu Calculator. Bản draw.io chính thức còn chờ nhóm tự vẽ theo mục 2.2. Xem [báo cáo Phase 1](air-quality-pipeline/docs/PHASE-1.md).

**Thay đổi v2.2 (đã kiểm chứng):**
- Runtime **Node.js 22** (`nodejs22.x`, JavaScript ESM `.mjs`, không TypeScript); test bằng `node:test` có sẵn.
- Đã gọi thử API thật (03/12/2026): HTTP 200, `start_date/end_date` lấy được dữ liệu từ 2025, 4 tháng/1 lần gọi OK, `us_aqi` kiểu number. Đợt kiểm chứng Phase 1 ghi nhận mức công bố `past_days` là 0–92 và phản hồi thử nghiệm với 93 trong [báo cáo Phase 1](air-quality-pipeline/docs/PHASE-1.md).
- Gọi 5 thành phố **song song** (`Promise.allSettled`); một thành phố lỗi **không throw** → báo qua metric `CitiesFailed`. Lambda async **MaximumRetryAttempts = 0**, Scheduler retry tối đa 1 lần (lần chạy kế tiếp tự lấp dữ liệu).
- Web dùng **1 file `data/dashboard.json`** (ghi atomic 1 lần PUT); Lambda có `GetObject` **đúng key đó** để giữ dữ liệu cũ của thành phố lỗi (`stale`).
- Heartbeat dùng metric **`DataAgeMinutes`** (tuổi của giờ dữ liệu mới nhất), không dùng `RecordsWritten`. EMF ghi thẳng `process.stdout`, timestamp metric = giờ của dữ liệu.
- Ngưỡng WHO 15 µg/m³ là **trung bình 24 giờ** → chỉ số là "số ngày trung bình PM2.5 > 15", không phải "số giờ".
- Projection range `2025-01-01,NOW+1DAYS` (NOW là UTC); escape `${!city}` khi dùng `Fn::Sub`.
- Workgroup bật `EnforceWorkGroupConfiguration`; bucket tên do stack sinh; deploy web chỉ upload file được liệt kê (không upload fixtures); CSP bằng response headers policy tùy chỉnh.
**Ngôn ngữ:** Kế hoạch tiếng Việt; website Workshop khi nộp phải đủ **VI/EN**.

> **Quy ước:** Số liệu, giá, giới hạn API trong tài liệu là **giả định thiết kế**, phải kiểm chứng ở Phase 1. Không tự tạo worklog, ảnh check-in, kết quả test hoặc minh chứng chưa có thật.

**Thay đổi so với v2.0:**
- Thêm **web dashboard công khai** (HTML/JS + Chart.js) phục vụ qua **CloudFront + S3 private (OAC)**.
- Lambda lấy cửa sổ 7 ngày từ API và xuất thêm 2 file JSON tóm tắt cho web; **không thêm API Gateway, không thêm Lambda**.
- Bucket web tách riêng khỏi bucket dữ liệu thô.
- Bổ sung test, chi phí, phase và mục Workshop cho phần web.

---

# 1. Tổng quan

## 1.1. Bài toán

Ô nhiễm không khí (đặc biệt bụi mịn PM2.5) ở các thành phố lớn Việt Nam ảnh hưởng trực tiếp tới sức khỏe, nhất là mùa đông ở Hà Nội. Người dân thường chỉ xem được chỉ số **tức thời**, không có **xu hướng** (giờ nào ô nhiễm nhất, thành phố nào tệ nhất) và không được **cảnh báo tự động** khi vượt ngưỡng nguy hại. Nhóm phân tích nhỏ thì thiếu **dữ liệu lịch sử** để truy vấn.

## 1.2. Giải pháp

Một hệ thống serverless trên AWS gồm 4 phần:

1. **Thu thập tự động** dữ liệu chất lượng không khí theo giờ cho 5 thành phố.
2. **Data lake** trên S3, phân vùng theo thành phố/ngày; **phân tích SQL** bằng Athena.
3. **Web dashboard công khai** qua HTTPS: AQI hiện tại, xu hướng 7 ngày, giờ cao điểm, xếp hạng thành phố, lời khuyên sức khỏe.
4. **Giám sát & cảnh báo**: CloudWatch dashboard/alarms, email khi ô nhiễm vượt ngưỡng hoặc pipeline hỏng.

## 1.3. Người dùng mục tiêu

| Nhóm | Dùng gì |
|---|---|
| Người dân | Web dashboard (điện thoại/máy tính), không cần đăng nhập |
| Người phân tích dữ liệu | Athena (SQL trên dữ liệu lịch sử nhiều tháng) |
| Người vận hành (sinh viên) | CloudWatch dashboard, alarms, email |

## 1.4. Thông số thiết kế

| Thông số | Giá trị | Ghi chú |
|---|---|---|
| Thành phố | 5: TP.HCM, Hà Nội, Đà Nẵng, Cần Thơ, Hải Phòng | Cấu hình trong file |
| Nguồn dữ liệu | Open-Meteo Air Quality API | Miễn phí, phi thương mại, không cần key; dữ liệu **mô hình CAMS**, không phải trạm đo |
| Tần suất thu thập | 1 lần / giờ | Đúng tần suất cập nhật của nguồn |
| Chỉ số | PM2.5, PM10, CO, NO2, SO2, O3, US AQI | |
| Cửa sổ dữ liệu web | 7 ngày gần nhất | |
| Backfill | 1–3 tháng (chốt theo giới hạn API) | Cho phân tích Athena |
| Chạy thật tối thiểu | ≥ 7 ngày liên tục (mục tiêu 14 ngày) | Minh chứng pipeline tự động |
| Ngưỡng cảnh báo | US AQI > 150 trong 2 giờ liên tiếp | Tham số hóa |
| Region | ap-southeast-2 (Sydney); CloudFront là dịch vụ global | Project AWS Try Catch Finally, profile `fcaj-workshop` |
| Runtime | Node.js 22 (`nodejs22.x`), ESM `.mjs` | `fetch` có sẵn + AWS SDK v3 |
| Web | HTML/CSS/JavaScript thuần + Chart.js | Không build step, không framework |

## 1.5. Tiêu chí hoàn thành

1. Scheduler tự gọi Lambda mỗi giờ và dữ liệu của 34 điểm đại diện xuất hiện trên S3 đúng phân vùng.
2. Chạy lại cùng giờ **không tạo bản ghi trùng** (idempotent).
3. Một thành phố lỗi không ảnh hưởng thành phố khác; dữ liệu lỗi không ghi đè dữ liệu tốt.
4. Backfill nạp đủ dữ liệu quá khứ theo khoảng ngày cấu hình.
5. Athena truy vấn được bằng partition projection; ≥ 6 query phân tích có ý nghĩa.
6. **Web dashboard mở được qua link HTTPS CloudFront**, hiển thị dữ liệu thật, tự cập nhật mỗi giờ; S3 không truy cập trực tiếp được.
7. Web hiển thị cảnh báo "dữ liệu cũ" khi dữ liệu quá 2 giờ; có trạng thái lỗi khi không tải được.
8. CloudWatch dashboard; alarm ô nhiễm và alarm pipeline gửi email SNS thật.
9. IAM least privilege, không bucket public, không hard-code credentials.
10. Hạ tầng dựng/xóa bằng **AWS SAM**; web deploy bằng 1 script.
11. Cost estimate bằng AWS Pricing Calculator, so sánh Billing thực tế.
12. Workshop VI/EN theo template FCAJ, có link demo + video.

---

# 2. Kiến trúc

## 2.1. Dịch vụ AWS

**4 dịch vụ chính:**

| Dịch vụ | Vai trò | Lý do chọn |
|---|---|---|
| **AWS Lambda** | Gọi API, chuẩn hóa, validate, ghi dữ liệu thô + JSON cho web, phát metric | Serverless, trả theo lượt; ~720 lần/tháng; không quản lý server |
| **Amazon S3** | (1) Data lake dữ liệu thô; (2) lưu file web tĩnh + JSON | Rẻ, bền, Athena đọc trực tiếp, Lifecycle Policy |
| **Amazon Athena** | Truy vấn SQL trên dữ liệu lịch sử | Serverless, trả theo dữ liệu quét, không dựng database |
| **Amazon CloudFront** | Phân phối web qua HTTPS, cache, bảo vệ S3 bằng OAC | HTTPS miễn phí với domain `*.cloudfront.net`, S3 giữ private, nhanh ở VN |

**Dịch vụ hỗ trợ:**

| Dịch vụ | Vai trò |
|---|---|
| Amazon EventBridge Scheduler | Kích hoạt Lambda mỗi giờ |
| Amazon CloudWatch | Logs, custom metrics (EMF), Alarms, Dashboard |
| Amazon SNS | Email cảnh báo |
| AWS IAM | Role least privilege |
| AWS Glue Data Catalog | Nơi Athena lưu định nghĩa bảng (dùng ngầm, không viết Glue job) |
| AWS SAM / CloudFormation | IaC: deploy và cleanup tái lập |

**Không dùng (có lý do):**

| Dịch vụ | Lý do không dùng |
|---|---|
| EC2 | Công việc chỉ chạy vài giây mỗi giờ; máy chạy 24/7 tốn ~$10+/tháng và phải tự vận hành |
| API Gateway + Lambda đọc dữ liệu | Web chỉ cần dữ liệu cập nhật mỗi giờ → file JSON tĩnh tạo sẵn rẻ và đơn giản hơn |
| QuickSight | Tính phí theo user/tháng |
| Glue ETL / Crawler | Dữ liệu nhỏ, partition projection đã đủ |
| VPC / NAT Gateway | Lambda chỉ gọi API public; NAT ~$30+/tháng |
| DynamoDB | S3 + Athena đủ cho phân tích; web đọc JSON tĩnh |
| Route 53 / domain riêng | Không bắt buộc; dùng domain CloudFront mặc định (mở rộng sau) |

## 2.2. Sơ đồ luồng dữ liệu

```text
                         ┌─────────────────────────────┐
                         │ Open-Meteo Air Quality API  │ (ngoài AWS)
                         └──────────────▲──────────────┘
                                        │ HTTPS GET (5 thành phố, cửa sổ 7 ngày)
EventBridge Scheduler ──(1h)──► Lambda: aqi-ingest ─────────────────────┐
                                  │            │                        │ EMF logs
               dữ liệu thô        │            │  JSON tóm tắt          ▼
                                  ▼            ▼                   CloudWatch
   S3 DATA bucket (private)              S3 WEB bucket (private)   Logs/Metrics
   raw/air_quality/city=/dt=/            index.html, assets/          │
             │                           data/dashboard.json       ┌──┴───┐
   Glue Data Catalog (projection)                                 ▼      ▼
             │                                   ▲              Dashboard Alarms
             ▼                                   │ OAC                     │
   Athena (workgroup giới hạn quét)       CloudFront (HTTPS)               ▼
             │                                   ▲                    SNS → Email
   S3 DATA: athena-results/ (7 ngày)             │
                                           Người dùng (trình duyệt)
```

> **Sơ đồ chính thức phải tự vẽ bằng draw.io với AWS Architecture Icons** và xuất `.xml` để nộp. Không dùng sơ đồ do GenAI tạo 100%.

## 2.3. Luồng xử lý một lần chạy (hourly)

1. Scheduler (`FlexibleTimeWindow: OFF`) gọi Lambda bất đồng bộ với `{"mode": "hourly"}`. Lambda async retry = 0.
2. Lambda tính thời điểm hiện tại theo giờ Việt Nam (UTC+7 cố định, VN không có DST).
3. Gọi **5 thành phố song song** (`Promise.allSettled`), mỗi thành phố (cô lập lỗi):
   1. Gọi API lấy **7 ngày gần nhất + hôm nay** (`past_days=7&forecast_days=1`), timeout 8 giây, retry tối đa 1 lần khi 5xx/429/timeout.
   2. Validate cấu trúc, độ dài mảng khớp nhau, giá trị không âm (cho phép null).
   3. Bỏ các giờ **> giờ hiện tại** (phần dự báo) và các giờ toàn null.
   4. Ghi đè file thô của **hôm qua và hôm nay**: `raw/air_quality/city=<city>/dt=<date>/data.jsonl` — chỉ khi số giờ hợp lệ của ngày đó ≥ số giờ kỳ vọng (hôm qua 24; hôm nay tới giờ hiện tại, cho phép trễ 2 giờ).
   5. Validate thất bại → **không ghi**, giữ file cũ, đánh dấu thành phố lỗi.
4. Đọc `data/dashboard.json` cũ (nếu có), cập nhật các thành phố thành công, giữ nguyên thành phố lỗi với `stale: true`, ghi lại **một lần PUT** (`Content-Type: application/json`, `Cache-Control: max-age=300`).
5. Ghi log JSON + metric EMF (`process.stdout`): `USAQI` theo thành phố (timestamp = giờ của dữ liệu), `CitiesFailed`, `DataAgeMinutes`.
6. Chỉ **throw** khi **cả 5 thành phố** lỗi hoặc ghi S3 thất bại → metric `Errors` tăng. Lỗi một phần chỉ báo qua `CitiesFailed`.

**Tự phục hồi:** mỗi lần chạy ghi lại hôm qua + hôm nay, nên giờ bị lỡ được lần sau tự lấp → không cần retry nhiều lớp.

## 2.4. Chế độ backfill

- Gọi thủ công: `{"mode": "backfill", "start_date": "2026-09-01", "end_date": "2026-11-30"}`.
- Validate: `start_date ≤ end_date`, không vượt giới hạn API, không ở tương lai.
- Chia thành đoạn nhỏ (ví dụ 30 ngày/lần gọi) để tránh timeout.
- Chỉ ghi dữ liệu thô (không cập nhật JSON web). Idempotent, chạy lại an toàn.

---

# 3. Thiết kế dữ liệu

## 3.1. Hai bucket tách biệt

```text
s3://aqi-data-<account-id>-<region>/          (private, KHÔNG gắn CloudFront)
├── raw/air_quality/
│   ├── city=hcm/dt=2026-12-02/data.jsonl
│   └── ...
└── athena-results/                           (Lifecycle: xóa sau 7 ngày)

s3://aqi-web-<account-id>-<region>/           (private, chỉ CloudFront đọc qua OAC)
├── index.html
├── about.html
├── assets/
│   ├── app.js
│   ├── styles.css
│   └── vendor/chart.umd.min.js               (tự host, không dùng CDN ngoài)
└── data/
    └── dashboard.json                        (Lambda ghi mỗi giờ, 1 file atomic)
```

Tên bucket do CloudFormation sinh (không đặt cứng) để có thể dựng stack thử song song.

**Lý do tách bucket:** dữ liệu thô và kết quả Athena **không bao giờ** lộ qua web; bucket policy của web bucket chỉ cho CloudFront distribution cụ thể đọc.

## 3.2. Bản ghi thô (minh họa, chưa phải dữ liệu thật)

```json
{"city":"hcm","city_name":"Ho Chi Minh City","lat":10.8231,"lon":106.6297,
 "ts_local":"2026-12-02T08:00","ts_utc":"2026-12-02T01:00:00Z","local_hour":8,
 "pm2_5":38.4,"pm10":52.1,"carbon_monoxide":410.0,"nitrogen_dioxide":21.3,
 "sulphur_dioxide":6.2,"ozone":48.0,"us_aqi":108,
 "source":"open-meteo-cams","ingested_at":"2026-12-02T01:05:12Z"}
```

Đơn vị: chất ô nhiễm µg/m³; `us_aqi` không đơn vị.

## 3.3. JSON cho web (contract giữa Lambda và frontend)

`data/dashboard.json`:

```json
{
  "schemaVersion": 1,
  "generatedAt": "2026-12-02T01:05:30Z",
  "source": "Open-Meteo Air Quality API (CAMS model data)",
  "windowDays": 7,
  "cities": [
    {
      "city": "hanoi", "name": "Hà Nội", "stale": false,
      "updatedAt": "2026-12-02T01:05:30Z",
      "latest": {"tsLocal": "2026-12-02T08:00", "usAqi": 168, "category": "unhealthy",
                 "pm2_5": 88.2, "pm10": 110.4},
      "series": [{"t": "2026-11-25T00:00", "usAqi": 120, "pm2_5": 45.1}],
      "hourlyAvgPm25": [52.1, 50.3, "... 24 giá trị"],
      "avgPm25": 61.2,
      "daysOverWho24h": 6
    }
  ]
}
```

`daysOverWho24h`: số ngày (đủ ≥ 18 giờ dữ liệu) có **trung bình 24 giờ** PM2.5 > 15 µg/m³ (hướng dẫn WHO 2021).

Contract được khóa ở Phase 1 trong `docs/DATA-CONTRACT.md`; mọi thay đổi phải cập nhật cả Lambda và web.

## 3.4. Bảng Athena (partition projection)

```sql
CREATE EXTERNAL TABLE aqi_db.air_quality_hourly (
  city_name        string,
  lat              double,
  lon              double,
  ts_local         string,
  ts_utc           string,
  local_hour       int,
  pm2_5            double,
  pm10             double,
  carbon_monoxide  double,
  nitrogen_dioxide double,
  sulphur_dioxide  double,
  ozone            double,
  us_aqi           double,
  source           string,
  ingested_at      string
)
PARTITIONED BY (city string, dt string)
ROW FORMAT SERDE 'org.openx.data.jsonserde.JsonSerDe'
LOCATION 's3://<data-bucket>/raw/air_quality/'
TBLPROPERTIES (
  'projection.enabled'        = 'true',
  'projection.city.type'      = 'enum',
  'projection.city.values'    = 'hcm,hanoi,danang,cantho,haiphong',
  'projection.dt.type'        = 'date',
  'projection.dt.format'      = 'yyyy-MM-dd',
  'projection.dt.range'       = '2025-01-01,NOW+1DAYS',
  'storage.location.template' = 's3://<data-bucket>/raw/air_quality/city=${city}/dt=${dt}/'
);
```

Partition projection → **không cần `MSCK REPAIR TABLE` hay Glue Crawler**. Bảng khai báo trong SAM (`AWS::Glue::Table`) để cleanup cùng stack. `NOW` tính theo UTC nên dùng `NOW+1DAYS` để không mất partition ngày VN từ 00:00–06:59; khi viết trong `Fn::Sub` phải escape `${!city}`, `${!dt}`.

## 3.5. Bộ query phân tích (Athena — dữ liệu dài hạn)

| Mã | Câu hỏi |
|---|---|
| Q1 | AQI mới nhất của từng thành phố |
| Q2 | PM2.5 trung bình theo **giờ trong ngày** trong 1–3 tháng |
| Q3 | Xếp hạng thành phố theo PM2.5 trung bình tháng |
| Q4 | Ngày thường vs cuối tuần |
| Q5 | Số ngày có trung bình 24h PM2.5 vượt hướng dẫn WHO (15 µg/m³) |
| Q6 | AQI max theo ngày (xu hướng nhiều tuần) |
| Q7 | **Data completeness:** số bản ghi / thành phố / ngày (kỳ vọng 24) |

Ví dụ Q2:

```sql
SELECT local_hour, ROUND(AVG(pm2_5), 1) AS avg_pm25
FROM aqi_db.air_quality_hourly
WHERE city = 'hanoi'
  AND dt BETWEEN '2026-11-01' AND '2026-11-30'
GROUP BY local_hour
ORDER BY local_hour;
```

**Phân vai:** web hiển thị **7 ngày gần nhất** cho người dân; Athena phân tích **nhiều tháng** cho người phân tích. Kết quả Athena (biểu đồ xuất từ CSV) đưa vào Workshop.

---

# 4. Web dashboard công khai

## 4.1. Nội dung

| Khu vực | Nội dung |
|---|---|
| Header | Tên dự án, "Cập nhật lúc …" (giờ VN), nguồn dữ liệu |
| Thẻ thành phố × 5 | US AQI, mức chất lượng (chữ + màu), PM2.5, lời khuyên sức khỏe ngắn |
| Biểu đồ 7 ngày | Đường US AQI; chọn 1 thành phố hoặc so sánh tất cả |
| Giờ cao điểm | Cột PM2.5 trung bình theo giờ trong ngày (7 ngày) |
| Xếp hạng | Bảng thành phố theo PM2.5 trung bình 7 ngày, số ngày vượt WHO (trung bình 24h) |
| Trang Giới thiệu | Kiến trúc, nguồn dữ liệu, **giới hạn** (dữ liệu mô hình, không phải trạm đo), link Workshop |

**Mức US AQI (EPA):** 0–50 Tốt (xanh lá) · 51–100 Trung bình (vàng) · 101–150 Kém cho nhóm nhạy cảm (cam) · 151–200 Kém (đỏ) · 201–300 Rất kém (tím) · 301+ Nguy hại (nâu đỏ).

## 4.2. Yêu cầu UX

- Responsive: điện thoại là ưu tiên (người dân xem trên mobile).
- Mức AQI luôn có **chữ kèm màu** (không chỉ dựa vào màu); contrast đạt mức cơ bản.
- Trạng thái: loading, lỗi tải dữ liệu (có nút thử lại), **dữ liệu cũ** (> 2 giờ → banner cảnh báo), thành phố `stale`.
- Tự tải lại dữ liệu mỗi 10 phút khi tab đang mở.
- Không có dữ liệu giả trên bản deploy; fixture chỉ dùng ở môi trường dev và ghi rõ.
- Song ngữ VI/EN trên web: **tùy chọn** (nếu còn thời gian); bắt buộc song ngữ là website Workshop.

## 4.3. Kỹ thuật

- HTML/CSS/JS thuần, Chart.js **tự host** trong `assets/vendor/` → không phụ thuộc CDN ngoài, CSP chặt.
- Không build step; deploy bằng `scripts/deploy-web.mjs`: **chỉ upload danh sách file cho phép** (`index.html`, `about.html`, `assets/**`), không upload `dev-fixtures/`, không đụng `data/` + CloudFront invalidation cho `/index.html`, `/about.html`, `/assets/*`.
- File tĩnh: cache ngắn cho HTML, dài cho assets; `data/dashboard.json`: `max-age=300` (Lambda đặt header khi ghi).
- CloudFront: origin S3 REST endpoint theo Region, **OAC (signing: always)**, bucket policy giới hạn đúng distribution ARN, Viewer Protocol Policy **redirect-to-https**, default root object `index.html`, **response headers policy tùy chỉnh** (HSTS, nosniff, frame-options, referrer-policy + CSP `default-src 'self'`).
- Price class bao gồm châu Á (để phục vụ từ edge gần Việt Nam).

---

# 5. Giám sát & cảnh báo (CloudWatch + SNS)

## 5.1. Logs

- Log group Lambda khai báo trong SAM, **retention 14 ngày**.
- Log JSON: `runId`, `mode`, `city`, `status`, `records`, `durationMs`, `errorType`. Không log toàn bộ response API.
- Logs Insights mẫu: lỗi theo thành phố, thời gian chạy trung bình.

## 5.2. Metrics (namespace `AQIPipeline`, Embedded Metric Format)

| Metric | Dimension | Số series |
|---|---|---|
| `USAQI` | City | 5 |
| `CitiesFailed` | — | 1 |
| `DataAgeMinutes` | — | 1 (tuổi giờ dữ liệu mới nhất, thành phố cũ nhất) |

**7 custom metrics** (≤ 10 miễn phí). Thêm metric có sẵn: Lambda Invocations/Errors/Duration; CloudFront Requests/4xx/5xx (CloudFront metrics nằm ở us-east-1).

## 5.3. Alarms

| Alarm | Điều kiện | Loại |
|---|---|---|
| `aqi-high-<city>` × 5 | `USAQI` Maximum > 150, 2/2 period 1h, missing = notBreaching | Nghiệp vụ (ô nhiễm) |
| `pipeline-errors` | Lambda `Errors` ≥ 1 **hoặc** `CitiesFailed` ≥ 1 trong 1h (2 alarm hoặc metric math) | Vận hành |
| `pipeline-heartbeat` | `FILL(DataAgeMinutes, 181)` > 180 trong 9/9 period 15 phút (khoảng 2 giờ 15 phút, tức lỡ hai lượt chạy) | Pipeline ngừng / dữ liệu không mới |

**7–8 alarms** (≤ 10 miễn phí). Gửi tới SNS topic `aqi-alerts` cho cả ALARM và OK.

**Phân biệt:** AQI cao là sự kiện **môi trường**; heartbeat/errors là sự kiện **hệ thống**. Thiếu dữ liệu không bao giờ được hiểu là "không khí sạch" (trên web hiển thị là "dữ liệu cũ").

## 5.4. CloudWatch Dashboard `AQI-Pipeline` (cho người vận hành)

- US AQI 5 thành phố (7 ngày); Lambda Invocations/Errors/Duration; RecordsWritten, CitiesFailed; trạng thái alarm; Logs Insights 20 lỗi gần nhất.

---

# 6. Bảo mật (Security Pillar)

| Hạng mục | Thực hiện |
|---|---|
| IAM Lambda | `s3:PutObject` trên `<data-bucket>/raw/air_quality/*`; `s3:GetObject` + `s3:PutObject` **chỉ** trên `<web-bucket>/data/dashboard.json`; ghi log group của chính nó. **Không** quyền xóa, list, hay ghi file web tĩnh. |
| IAM Scheduler | Chỉ `lambda:InvokeFunction` trên đúng function `aqi-ingest`. |
| IAM người phân tích | Dùng đúng workgroup Athena (bật `EnforceWorkGroupConfiguration`, output cố định `athena-results/`), đọc `raw/`, đọc bảng `aqi_db`. |
| IAM deploy web | Chỉ `s3:PutObject/DeleteObject/ListBucket` trên web bucket (trừ `data/*`) + `cloudfront:CreateInvalidation` cho distribution đó. |
| S3 (cả 2 bucket) | Block Public Access (4 tùy chọn), SSE-S3, bucket policy **từ chối non-TLS**. |
| Web bucket | Bucket policy chỉ cho `cloudfront.amazonaws.com` với điều kiện `AWS:SourceArn` = distribution của dự án. |
| Data bucket | Không gắn CloudFront → dữ liệu thô/kết quả Athena không thể truy cập từ Internet. |
| CloudFront | HTTPS bắt buộc, security headers, CSP `'self'`. |
| Credentials | Không có secret (Open-Meteo không cần key). Không commit `samconfig.toml` thật; dùng CLI profile. Nếu đổi sang OpenAQ → **SSM Parameter Store SecureString**. |
| Tài khoản | Phiên đăng nhập có MFA cho project AWS và thông tin xác thực ngắn hạn qua profile `fcaj-workshop`. |
| Dữ liệu | Dữ liệu môi trường công khai, không có thông tin cá nhân; web không có form nhập liệu. |
| Input | Backfill validate ngày/khoảng ngày; danh sách thành phố cố định, không nhận URL từ ngoài. |

---

# 7. Dự toán & tối ưu chi phí

## 7.1. Giả định tải (30 ngày)

| Chỉ số | Giá trị |
|---|---|
| Lambda invocations | 24 × 30 = **720** (+ backfill/test) |
| Thời gian chạy | ~5–8 giây × 256 MB (Arm64) |
| S3 PUT (data + web JSON) | 720 × (10 + 1) = **7.920** (+ backfill, deploy và query) |
| Dung lượng S3 | < 10 MB (dữ liệu thô 3 tháng + web) |
| Athena | ~200 query × tối thiểu 10 MB ≈ 2 GB quét |
| CloudFront | Giả định **3.000 lượt xem/tháng** × ~350 KB ≈ 1 GB; ~20.000 requests |
| CloudWatch | 7 metrics, 8 alarms, 1 dashboard, < 100 MB logs |
| SNS email | < 100 email |

## 7.2. Ước tính (ap-southeast-2)

AWS Pricing Calculator lưu Workload estimate **$6,21/tháng** cho tải dự kiến tại Sydney, khớp với phép tính theo đơn giá công khai sau khi làm tròn. [Dự toán Sydney](air-quality-pipeline/docs/COST.md) ghi rõ khối lượng, chênh lệch và cách xuất. Đối chiếu Billing sau khi triển khai được duyệt.

## 7.3. Chiến lược tối ưu

1. **Web đọc JSON tĩnh tạo sẵn** thay vì API Gateway + Lambda mỗi lượt xem → chi phí không tăng theo số người xem (chỉ CloudFront).
2. **CloudFront cache** (`max-age=300` cho data, dài hạn cho file tĩnh) → giảm request về S3.
3. **Partition projection + lọc `dt`/`city`** → Athena chỉ quét đúng phân vùng (minh chứng "Data scanned" trước/sau).
4. **Workgroup giới hạn bytes quét/query** ở mức 10 MiB theo template hiện tại.
5. **S3 Lifecycle:** `athena-results/` xóa sau 7 ngày.
6. **Không chuyển Glacier/IA** cho dữ liệu thô: file ~7 KB, các lớp IA/Glacier tính tối thiểu 128 KB/object + phí chuyển lớp → **đắt hơn** Standard.
7. Lambda Arm64 256 MB, chạy 1 lần/giờ; log retention 14 ngày; 7 custom metrics.
8. AWS Budget $10/tháng với cảnh báo $5 và $10. Spend Limit $20/tháng của project được giữ nguyên.
9. Mở rộng: chuyển dữ liệu cũ sang Parquet bằng Athena CTAS.

---

# 8. Reliability & Well-Architected

| Pillar | Cách triển khai | Evidence |
|---|---|---|
| Operational Excellence | SAM IaC, script deploy web, structured logs, dashboard, runbook | Template, ảnh dashboard |
| Security | Least privilege, 2 bucket private, OAC, TLS-only, security headers, MFA | Policy JSON, test 403/AccessDenied |
| Reliability | Cô lập lỗi từng thành phố, retry giới hạn, idempotent overwrite, tự phục hồi, heartbeat alarm, web hiển thị stale | T03–T05, T11, T18 |
| Performance Efficiency | CDN edge châu Á, JSON tạo sẵn, partition projection | Thời gian tải trang, bytes scanned |
| Cost Optimization | Serverless, JSON tĩnh thay API, cache, lifecycle, workgroup limit, Budgets | Calculator + Billing |
| Sustainability | Chạy theo nhu cầu, không tài nguyên chạy nền 24/7 | Lý giải lựa chọn |

---

# 9. Repository & công nghệ

```text
air-quality-pipeline/
├── src/
│   └── ingest/
│       ├── app.mjs           # handler: hourly | backfill
│       ├── client.mjs        # Open-Meteo, timeout, retry
│       ├── transform.mjs     # chuẩn hóa, validate, lọc giờ tương lai
│       ├── summary.mjs       # tạo dashboard.json, mức AQI
│       ├── storage.mjs       # ghi/đọc S3
│       ├── metrics.mjs       # EMF
│       ├── cities.mjs
│       └── package.json
├── web/
│   ├── index.html
│   ├── about.html
│   ├── assets/{app.js, styles.css, vendor/chart.umd.min.js}
│   └── dev-fixtures/         # chỉ dùng local, không deploy
├── tests/                    # node:test, không gọi mạng
│   └── fixtures/
├── athena/queries/           # Q1–Q7 .sql
├── template.yaml             # SAM: Lambda, Scheduler, 2 bucket, CloudFront+OAC, Glue table,
│                             #      Athena workgroup, alarms, dashboard, SNS
├── samconfig.toml.example
├── scripts/
│   ├── deploy-web.mjs
│   ├── backfill.mjs
│   ├── dev-server.mjs        # xem web local với fixture
│   └── cleanup.mjs
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DATA-CONTRACT.md
│   ├── COST.md
│   ├── TEST-PLAN.md
│   ├── RUNBOOK.md
│   └── architecture.drawio   # tự vẽ, xuất .xml để nộp
├── README.md
└── .gitignore
```

| Nhóm | Công nghệ |
|---|---|
| Backend | Node.js 22 (ESM), `fetch`, AWS SDK v3 (`@aws-sdk/client-s3`), Embedded Metric Format |
| Web | HTML/CSS/JavaScript thuần, Chart.js (tự host) |
| IaC & deploy | AWS SAM CLI, AWS CLI v2 |
| Test | `node:test` (có sẵn), S3 client được inject để giả lập; kiểm tra web thủ công + Lighthouse (mobile) |
| Công cụ | Git, VS Code, draw.io, Hugo (website Workshop), AWS Pricing Calculator |

**Cách làm việc:** Claude implement backend/IaC và tích hợp; phần UI web có thể giao Antigravity trong phạm vi `web/` theo data contract; Codex chỉ review diff read-only; người dùng duyệt mỗi gate dựa trên evidence thật.

---

# 10. Roadmap & cổng nghiệm thu

> **Phạm vi triển khai hiện tại:** 34 điểm đại diện đã được tích hợp vào `main`. Dùng [Checklist P2](air-quality-pipeline/docs/PHASE-2-CHECKLIST.md) cho cổng triển khai và [dự toán 34 điểm](air-quality-pipeline/docs/COST.md#kịch-bản-mở-rộng-34-điểm-đại-diện) khi đối chiếu chi phí. Thiết kế gốc và bằng chứng Phase 0/1 dùng phạm vi năm điểm.

> **Nguyên tắc:** deploy pipeline **sớm nhất có thể** (cuối P2) để dữ liệu thật tích lũy song song.

| Phase | Nội dung | Thời lượng | PASS khi | Evidence |
|---|---|---|---|---|
| **P0 – Chuẩn bị** | MFA, quyền IAM, profile `fcaj-workshop`, AWS CLI, SAM CLI, Python, Git; Budget và Spend Limit | 1 ngày | STS đúng project, Budget đã tạo và quyền đã xác minh | [Báo cáo Phase 0](air-quality-pipeline/docs/PHASE-0.md), ảnh Budgets và AWS Settings |
| **P1 – Thiết kế** | Kiểm chứng API; chốt schema + data contract web; vẽ draw.io; Calculator | 1–2 ngày | Gọi API thật bằng curl; contract khóa | curl output, sơ đồ, Calculator |
| **P2 – Ingest** | Lambda + data bucket + Scheduler (SAM), unit tests | 2–3 ngày | Hai lượt lịch liên tiếp ghi đủ 34 điểm vào S3 và dashboard, test PASS | Ảnh S3, CloudWatch logs, npm test |
| **P3 – Backfill** | Chế độ backfill 1–3 tháng | 1 ngày | Số phân vùng khớp số ngày × số điểm đã chọn (34 mặc định) | Ảnh S3, log |
| **P4 – Athena** | Glue table + projection, workgroup, Q1–Q7 | 2 ngày | 7 query đúng; bytes scanned nhỏ | Ảnh kết quả + bytes scanned |
| **P5 – Monitoring** | EMF metrics, 8 alarms, SNS, CloudWatch dashboard | 2 ngày | Nhận email ALARM và OK thật | Dashboard, alarm history, email |
| **P6 – Web** | `summary.py` + JSON; web bucket + CloudFront OAC; UI; deploy script | 3–4 ngày | Link HTTPS mở được trên mobile, dữ liệu thật; S3 trực tiếp bị 403 | Link, ảnh desktop/mobile, Lighthouse |
| **P7 – Security & Test** | IAM review, T01–T20, đo chi phí tuần đầu | 2 ngày | Test chính PASS | Bảng test, ảnh Billing |
| **P8 – Workshop & nộp** | Website FCAJ VI/EN, video, redeploy ở stack mới, cleanup | 5–7 ngày | Workshop mở được, người khác làm theo được | Link Workshop, video |

**Tổng:** khoảng **4 tuần** ở mức 3–4 giờ/ngày. Khi quay video sẽ có ≥ 2 tuần dữ liệu thật + dữ liệu backfill.

---

# 11. Kế hoạch kiểm thử

| Mã | Tình huống | Cách tạo | Kỳ vọng |
|---|---|---|---|
| T01 | Chạy hourly bình thường | Theo dõi hai lượt Scheduler liên tiếp | Đủ 34 phân vùng theo ngày Việt Nam và dashboard v1 cập nhật ở mỗi lượt |
| T02 | Chạy lại cùng giờ | Invoke tay 2 lần | Mỗi file ≤ 24 dòng, không trùng (Q7) |
| T03 | API lỗi/timeout | `API_BASE_URL` trỏ host sai | Retry rồi báo lỗi; Errors alarm → email |
| T04 | Một điểm lỗi | Mô phỏng API lỗi tại một điểm | 33 điểm còn lại vẫn ghi, `CitiesFailed=1` và web đánh dấu stale |
| T05 | Response sai định dạng | Unit test fixture hỏng | Không ghi đè file cũ |
| T06 | Lọc giờ tương lai | Unit test | Không có bản ghi > giờ hiện tại |
| T07 | Backfill hợp lệ | `scripts/backfill.mjs` | Đủ phân vùng cho mỗi cặp điểm và ngày đã chọn |
| T08 | Backfill input sai | end < start, tương lai, quá dài | Từ chối, log rõ lý do |
| T09 | Partition pruning | Query có/không `WHERE dt` | Bytes scanned chênh lệch rõ |
| T10 | Workgroup config | Chạy query với output location khác | Workgroup ép về `athena-results/`; cutoff 10 MB hiển thị trong cấu hình (dữ liệu nhỏ nên không tái hiện được việc hủy query — ghi rõ) |
| T11 | Pipeline ngừng | Disable schedule cho tới khi lỡ hai lượt chạy | Heartbeat ALARM → email khoảng 2 giờ 15 phút sau lượt chạy cuối (cộng vài phút đánh giá của CloudWatch); enable → OK |
| T12 | AQI cao | Dữ liệu thật (Hà Nội mùa đông) hoặc `set-alarm-state` | Email cảnh báo ô nhiễm |
| T13 | IAM least privilege | Lambda thử đọc/xóa object, ghi `index.html` | AccessDenied |
| T14 | Truy cập S3 trực tiếp | URL S3 của cả 2 bucket | 403 |
| T15 | Dữ liệu thô qua web | `https://<cf>/raw/...` | Không tồn tại (404/403) |
| T16 | HTTP → HTTPS | Mở `http://<cf>` | Redirect HTTPS; có security headers |
| T17 | Mức AQI trên web | Unit test hàm phân loại (biên 50/51, 100/101, 150/151...) | Đúng mức + màu + chữ |
| T18 | Dữ liệu cũ | Tắt schedule > 2 giờ | Web hiển thị trạng thái "Dữ liệu cũ" |
| T19 | JSON lỗi/thiếu | Dev fixture hỏng hoặc chặn request | Web hiện trạng thái lỗi + thử lại, không vỡ trang |
| T20 | Mobile & redeploy | Viewport 375px; `sam deploy` stack mới → `sam delete` | Không vỡ layout; dựng lại & xóa sạch |

**Trung thực:** nếu T12 dùng `set-alarm-state`, ghi rõ là mô phỏng trạng thái alarm.

## 11.1. Kịch bản video demo (~5–6 phút)

1. Mở **link web trên điện thoại**, chọn một trong 34 điểm và xem biểu đồ theo giờ cùng mốc ô nhiễm cao điểm.
2. Bài toán + sơ đồ kiến trúc.
3. Scheduler → log Lambda → file mới trên S3 → `data/dashboard.json` cập nhật → web đổi giờ "Cập nhật lúc".
4. Athena: Q2, Q3 trên dữ liệu nhiều tháng; chỉ ra bytes scanned.
5. CloudWatch dashboard + fault demo (disable schedule) → email ALARM → web hiện "dữ liệu cũ" → khôi phục → email OK.
6. Bảo mật: truy cập S3 trực tiếp bị 403.
7. Bảng chi phí và cleanup.

---

# 12. Clean-up

0. **Tắt schedule trước**, dừng backfill/query đang chạy, chờ vài phút để lượt invoke cuối kết thúc (tránh Lambda ghi lại vào bucket vừa làm rỗng).
1. Làm rỗng 2 bucket: `aws s3 rm s3://<data-bucket> --recursive` và `aws s3 rm s3://<web-bucket> --recursive`.
2. Xóa stack: `sam delete --stack-name aqi-pipeline` (Lambda, Scheduler, IAM, log group, Glue, Athena workgroup, alarms, dashboard, SNS, CloudFront, bucket). CloudFront cần vài phút để disable và xóa.
3. Kiểm tra: CloudFormation không còn stack; S3 không còn bucket; CloudFront không còn distribution; CloudWatch không còn alarm/dashboard/log group `aqi-*`.
4. Xóa Budget (nếu không dùng) và kiểm tra Billing sau 24–48 giờ.

`scripts/cleanup.sh` tự động bước 1–3, có xác nhận trước khi xóa.

---

# 13. Rủi ro

| Rủi ro | Mức | Giảm thiểu |
|---|---|---|
| API Open-Meteo đổi/giới hạn/ngừng | TB | Kiểm chứng P1; cô lập `client.py`; dự phòng OpenAQ |
| Giới hạn dữ liệu quá khứ ngắn hơn dự kiến | TB | Backfill theo khả năng thật; chạy thật lâu hơn |
| Dữ liệu là mô hình, không phải trạm đo | Thấp | Ghi rõ trên web (trang Giới thiệu) và báo cáo |
| Pipeline ngừng mà không biết | Cao | Heartbeat alarm; web banner dữ liệu cũ |
| Lộ dữ liệu thô qua web | TB | Tách bucket; chỉ web bucket gắn CloudFront |
| Web hiển thị dữ liệu cũ do cache | Thấp | `max-age=300` cho data; hiển thị "Cập nhật lúc" |
| JSON contract lệch giữa Lambda và web | TB | `DATA-CONTRACT.md`, unit test schema |
| Athena quét nhiều | Thấp | Partition projection + workgroup limit |
| Vượt chi phí | Thấp | Budgets, Calculator, Billing hàng tuần |
| Lộ credentials | Cao | Không secret trong code, `.gitignore`, CLI profile |
| Không có AQI cao thật để demo | TB | Hà Nội tháng 12 thường ô nhiễm; dự phòng `set-alarm-state` (ghi rõ mô phỏng) |
| Phần web kéo dài | TB | Giữ HTML/JS thuần; VI/EN trên web là tùy chọn |
| Trễ Worklog/Blogs/Events | Cao | Theo dõi song song hàng tuần |

---

# 14. Đối chiếu yêu cầu FCAJ

| Yêu cầu | Đáp ứng |
|---|---|
| Use-case thực tế trên AWS | Data pipeline + analytics + web công khai về chất lượng không khí VN |
| ≥ 3 dịch vụ AWS | Lambda, S3, Athena, CloudFront (+ dịch vụ hỗ trợ) |
| Sơ đồ chuẩn AWS, tự vẽ | draw.io + AWS icons, xuất `.xml` |
| Giải thích lựa chọn dịch vụ | Mục 2.1 (kể cả dịch vụ **không** dùng và lý do) |
| Well-Architected | Mục 8 |
| Least privilege, hạn chế public, không hard-code | Mục 6 |
| Reproducible step-by-step | SAM + script + lab guide mục 15 |
| **Live demo** | **Link web CloudFront** + video mục 11.1 |
| Log, Metric, Alert | Mục 5 |
| Kiểm thử kịch bản lỗi | T03–T05, T08, T10–T11, T14–T19 |
| Cost estimate (Calculator) | Mục 7 — **thiếu = 0 điểm Trình bày** |
| Cost optimization | Mục 7.3 |
| Clean-up | Mục 12 |
| Song ngữ VI/EN | Website Workshop FCAJ |
| Đóng góp cá nhân / sáng tạo | JSON tĩnh thay API, partition projection, tự phục hồi, heartbeat, tách bucket, phân tích Glacier không có lợi |
| Troubleshooting | Ghi lại lỗi **thật** gặp phải |

---

# 15. Đề cương Workshop (VI/EN)

1. **Overview** — bài toán, mục tiêu, demo link, kiến trúc tổng quan.
2. **Prerequisites** — tài khoản AWS, Region, quyền IAM, AWS CLI, SAM CLI, Python, Git.
3. **Architecture & Data Flow** — sơ đồ, lý do chọn/không chọn dịch vụ, data model, data contract.
4. **Step 1:** Chuẩn bị môi trường & Budget.
5. **Step 2:** Khám phá API bằng curl.
6. **Step 3:** Viết & test Lambda ingest (local).
7. **Step 4:** Deploy SAM: data bucket, Lambda, Scheduler, IAM.
8. **Step 5:** Backfill dữ liệu.
9. **Step 6:** Athena: bảng, workgroup, query phân tích.
10. **Step 7:** CloudWatch metrics, alarms, SNS, dashboard.
11. **Step 8:** Web dashboard: S3 private + CloudFront OAC, deploy web.
12. **Testing & Validation** — test lỗi, alarm, IAM, bảo mật web.
13. **Cost Estimation & Optimization**.
14. **Troubleshooting** — lỗi thật đã gặp.
15. **Clean-up**.
16. **Demo, kết luận, hạn chế, hướng phát triển** (domain riêng, OpenAQ trạm thật, Parquet, Telegram alert, bản đồ).

Mỗi bước: mục tiêu → lệnh/file cấu hình (code block có highlight) → screenshot thật → kết quả mong đợi → cách xác minh.

## 15.1. Blog đề xuất (3 bài nhóm)

1. Building a Serverless Data Pipeline with Lambda, S3 and Athena.
2. Hosting a Secure Static Dashboard with S3, CloudFront and OAC.
3. Monitoring a Data Pipeline with CloudWatch Embedded Metrics and Alarms.

(Đề xuất, chưa viết/đăng. Chốt với nhóm vì Blogs là phần dùng chung.)

---

# 16. Hồ sơ cá nhân FCAJ (quản lý song song)

- [ ] Thông tin sinh viên.
- [ ] Worklog Week 1–12, ghi **đúng việc thật đã làm** + references.
- [ ] ≥ 3 Events có ảnh check-in rõ mặt.
- [ ] 3 Blogs nhóm đã đăng AWS Study Group.
- [ ] Self-evaluation (8 tiêu chí, Tốt/Khá/TB + nhận xét).
- [ ] Sharing & Feedback.
- [ ] Nếu cần mộc: ≥ 3 tháng thực tập, ≥ 10 buổi văn phòng.
- [ ] Nộp Workshop link + báo cáo trên FCAJ Portal; đại diện nhóm nộp summary `.md` + architecture `.xml`.

---

# 17. Cần xác minh trước khi triển khai

- [ ] Tham số API Open-Meteo: `hourly`, `past_days`, `start_date`/`end_date`, timezone; giới hạn dữ liệu quá khứ; rate limit.
- [ ] Loại tài khoản AWS (Free plan / credits / Free Tier cũ) và Region.
- [ ] Ngưỡng AQI cảnh báo (150 hay 100) và danh sách thành phố cuối cùng.
- [ ] Web có cần song ngữ VI/EN không (tùy chọn).
- [ ] Hạn nộp Workshop và ngày cần mộc (điều kiện "nộp trước 15 ngày" chưa có trong văn bản quy định đã cung cấp — cần kiểm tra nguồn).
- [ ] Phiên bản template FCAJ và barem mới nhất.
- [ ] Phân công Blogs và người nộp summary/XML trong nhóm.

---

**KẾT THÚC MASTER PLAN v2.1**
**Bước tiếp theo:** Hoàn thành bản draw.io tự vẽ và duyệt Phase 1 trước khi bắt đầu P2. Triển khai lên AWS cần phê duyệt riêng.
