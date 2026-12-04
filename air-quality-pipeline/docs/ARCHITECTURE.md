# Kiến trúc và luồng dữ liệu

Bản tham chiếu kỹ thuật Phase 1 dựa trên Master Plan v2.2, [SAM template](../template.yaml) và [hợp đồng dữ liệu](DATA-CONTRACT.md). Nhóm dùng bản này để tự vẽ và xuất sơ đồ draw.io với AWS Architecture Icons theo mục 2.2 của Master Plan.

```mermaid
flowchart LR
    Source[Open-Meteo Air Quality API]
    Browser[Trình duyệt]
    Analyst[Người phân tích]
    Email[Email cảnh báo]
    CDN[Amazon CloudFront toàn cầu]

    subgraph Sydney[Asia Pacific Sydney · ap-southeast-2]
        Schedule[EventBridge Scheduler]
        Ingest[AWS Lambda · Node.js 22]
        Lake[Amazon S3 private · raw và athena-results]
        Web[Amazon S3 private · HTML, assets, dashboard.json]
        Glue[AWS Glue Data Catalog]
        Athena[Amazon Athena workgroup]
        CW[Amazon CloudWatch · Logs, EMF, dashboard, alarms]
        SNS[Amazon SNS]

        Schedule -->|Mỗi giờ, phút 05| Ingest
        Ingest -->|JSON Lines theo ngày và thành phố| Lake
        Ingest -->|Ghi một tệp dashboard| Web
        Ingest -->|Structured logs và EMF| CW
        Athena -->|Đọc định nghĩa bảng| Glue
        Athena -->|Đọc raw, ghi kết quả| Lake
        CW -->|ALARM và OK| SNS
    end

    Ingest -->|HTTPS GET · 5 thành phố| Source
    Analyst -->|SQL| Athena
    Browser -->|HTTPS| CDN
    CDN -->|OAC ký request| Web
    SNS --> Email
```

| Sơ đồ draw.io cần thể hiện | Chi tiết lấy từ repo |
|---|---|
| Ranh giới region và công khai | Lambda, Scheduler, S3, Glue, Athena, CloudWatch và SNS tại Sydney. CloudFront toàn cầu phục vụ trình duyệt qua HTTPS, chỉ gắn web bucket qua OAC. |
| Ingest | Scheduler gọi Lambda lúc phút 05. Lambda lấy dữ liệu CAMS theo giờ Việt Nam. Backfill gọi thủ công từ CLI, kiểm tra đủ 24 giờ riêng biệt cho từng ngày trong phạm vi của mỗi thành phố rồi ghi các phân vùng thô tương ứng. |
| Hai bucket private | Data bucket chứa JSON Lines theo `city`/`dt` và kết quả Athena hết hạn sau 7 ngày. Web bucket chứa HTML, assets và duy nhất `data/dashboard.json` cho dữ liệu công khai. |
| Phân tích và giám sát | Athena dùng Glue partition projection và workgroup bắt buộc output location, cutoff 10 MiB. CloudWatch nhận EMF, có tám alarms và một dashboard. SNS chuyển trạng thái ALARM/OK tới email. |
| Phân quyền | Role Scheduler chỉ invoke Lambda đích. Role Lambda ghi raw, đọc/ghi đúng khóa dashboard và ghi log. Cả hai bucket chặn public access và từ chối non-TLS. |

Sơ đồ chính thức cho hồ sơ FCAJ cần được nhóm tự vẽ bằng draw.io với AWS Architecture Icons và xuất `.xml`. Bản này cung cấp tên dịch vụ, mũi tên và ranh giới để nhóm rà soát bản vẽ, theo [mục 2.2 và 14 của Master Plan](../../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md). Trạng thái sơ đồ là **UNVERIFIED**. Ở mốc GitHub `d0edcdd`, chưa có `docs/architecture.drawio` hoặc `docs/architecture.xml` để kiểm tra mở và chỉnh sửa trên diagrams.net. [Báo cáo rà soát Phase 1](PHASE-1.md#h-rà-soát-cuối-phase-1)
