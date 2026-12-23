# Kiến trúc và luồng dữ liệu

Bản draw.io chuyển thể luồng dữ liệu ở §2.2 của Master Plan v2.2 và đã được đối chiếu với [SAM template](../template.yaml), Lambda, Athena và [hợp đồng dữ liệu](DATA-CONTRACT.md). Bản 16/12/2026 vẽ lại theo stack đang chạy: 34 điểm, dùng biểu tượng và khung AWS Cloud/Region chuẩn, đánh số 1–5 khớp phần luồng dữ liệu của Workshop 5.1. Bản này do công cụ AI dựng, đã hiển thị đúng bằng bộ render của diagrams.net. Nhóm dùng bản này để hoàn thiện sơ đồ nộp theo yêu cầu tự vẽ của Master Plan. [Draw.io](architecture.drawio) · [XML](architecture.xml) · [Ảnh PNG](architecture.png) · [PR #2](https://github.com/thiujt/AWS-Project/pull/2/files)

![Bản thiết kế luồng dữ liệu CAMS qua AWS Sydney, Amazon CloudFront và dashboard](architecture.png)

```mermaid
flowchart LR
    Source[Open-Meteo Air Quality API]
    Browser[Trình duyệt]
    Analyst[Người phân tích]
    Email[Email cảnh báo]
    CDN[Amazon CloudFront toàn cầu]
    IAM[AWS IAM toàn cầu]
    Ops[CloudWatch dashboard toàn cầu]

    subgraph Sydney[Asia Pacific Sydney · ap-southeast-2]
        Schedule[EventBridge Scheduler]
        Ingest[AWS Lambda · Node.js 22]
        Lake[Amazon S3 private · raw và athena-results]
        Web[Amazon S3 private · HTML, assets, dashboard.json]
        Glue[AWS Glue Data Catalog]
        Athena[Amazon Athena workgroup]
        CW[Amazon CloudWatch · Logs, EMF, alarms]
        SNS[Amazon SNS]

        Schedule -->|Mỗi giờ, phút 05| Ingest
        Ingest -->|JSON Lines theo ngày và thành phố| Lake
        Ingest -->|Ghi một tệp dashboard| Web
        Ingest -->|Structured logs và EMF| CW
        Athena -->|Đọc định nghĩa bảng| Glue
        Athena -->|Đọc raw, ghi kết quả| Lake
        CW -->|ALARM và OK| SNS
    end

    Ingest -->|HTTPS GET · 34 điểm| Source
    IAM -.->|Role Lambda| Ingest
    Ops -->|Đọc metrics Sydney| CW
    Analyst -->|SQL| Athena
    Browser -->|HTTPS| CDN
    CDN -->|OAC ký request| Web
    SNS --> Email
```

| Sơ đồ draw.io cần thể hiện | Chi tiết lấy từ repo |
|---|---|
| Ranh giới region và công khai | Lambda, Scheduler, S3, Glue, Athena, CloudWatch và SNS tại Sydney. IAM và CloudFront nằm ngoài ranh giới Sydney. CloudFront phục vụ trình duyệt qua HTTPS và truy cập riêng web bucket bằng OAC. |
| Ingest | Scheduler gọi Lambda lúc phút 05. Lambda lấy dữ liệu CAMS theo giờ Việt Nam. Backfill gọi thủ công từ CLI, kiểm tra đủ 24 giờ riêng biệt cho từng ngày trong phạm vi của mỗi thành phố rồi ghi các phân vùng thô tương ứng. |
| Hai bucket private | Data bucket chứa JSON Lines theo `city`/`dt` và kết quả Athena hết hạn sau 7 ngày. Web bucket chứa HTML, assets và duy nhất `data/dashboard.json` cho dữ liệu công khai. |
| Phân tích và giám sát | Athena dùng Glue partition projection và workgroup bắt buộc output location, cutoff 10 MiB. CloudWatch nhận EMF và có tám alarms tại Sydney. Dashboard CloudWatch là tài nguyên toàn cầu hiển thị metrics Sydney. SNS chuyển trạng thái ALARM/OK tới email. [CloudWatch Dashboard](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-cloudwatch-dashboard.html) |
| Phân quyền | Role Scheduler chỉ invoke Lambda đích. Role Lambda ghi raw, đọc/ghi đúng khóa dashboard và ghi log. Cả hai bucket chặn public access và từ chối non-TLS. |

Biểu tượng lấy từ thư viện AWS trong draw.io. Sơ đồ thể hiện stack ứng dụng đã triển khai tại Sydney từ 14/12/2026 và đã đối chiếu với `template.yaml`. Bản nộp FCAJ chờ nhóm trực tiếp hoàn thiện và xác nhận theo [mục 2.2 và 14 của Master Plan](../../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md). [AWS Architecture Icons](https://aws.amazon.com/architecture/icons/) · [Bằng chứng kiểm tra](PHASE-1.md#i-kiểm-tra-sơ-đồ-và-hồ-sơ-nghiệm-thu)
