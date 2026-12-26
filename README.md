# Vietnam Air Quality — FCAJ Workshop (nhóm)

Pipeline serverless thu thập dữ liệu chất lượng không khí CAMS qua Open-Meteo theo giờ cho 34 điểm đại diện tại Việt Nam. Dữ liệu được lưu trên S3, phân tích bằng Athena và hiển thị trên dashboard qua CloudFront. [Phạm vi 34 địa phương](air-quality-pipeline/docs/VIETNAM-COVERAGE.md)

[Dashboard](https://d24mmvmp0on6hb.cloudfront.net/) · [Báo cáo chung VI/EN](https://thiujt.github.io/FCAJ-Report/) · [Video demo 05:12](https://github.com/thiujt/AWS-Project/blob/ddb9591e143b94d0f075a0b7a0f035bc6e8b55cb/workshop/demo.mp4)

| Thư mục / file | Nội dung |
|---|---|
| [`AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md`](AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md) | Plan tổng: kiến trúc, chi phí, test, roadmap, đề cương Workshop |
| [`air-quality-pipeline/`](air-quality-pipeline/) | Source code + hạ tầng (AWS SAM) — **hướng dẫn deploy ở [README](air-quality-pipeline/README.md)** |
| [`air-quality-pipeline/PROJECT-STATUS.md`](air-quality-pipeline/PROJECT-STATUS.md) | Tiến độ, bằng chứng kiểm thử và bàn giao nhóm |
| [`air-quality-pipeline/docs/DATA-CONTRACT.md`](air-quality-pipeline/docs/DATA-CONTRACT.md) | Định dạng dữ liệu S3 / dashboard.json / metrics |
| [`air-quality-pipeline/docs/TASK-BOARD.md`](air-quality-pipeline/docs/TASK-BOARD.md) | Bảng việc của nhóm: ai làm gì, trạng thái, phụ thuộc |
| [`workshop/`](workshop/) | Bản nháp kỹ thuật và tệp minh chứng của nhóm. Bản dùng để rà báo cáo là [FCAJ-Report](https://thiujt.github.io/FCAJ-Report/). |

## Trạng thái dự án

Stack `aqi-pipeline` triển khai tại Sydney ngày 14/12/2026. Hồ sơ triển khai ghi nhận hai lượt Scheduler đầu đủ 34 điểm, 3.060 phân vùng lịch sử và bảy truy vấn Athena. Phép thử riêng xác nhận nhận được cả email ALARM và OK. [Bằng chứng triển khai](air-quality-pipeline/docs/PHASE-2-CHECKLIST.md)

Đợt kiểm tra Phase 7 ngày 23/12 đối chiếu 218/218 khung giờ theo lịch. Kết quả thử lại Heartbeat, kiểm tra dashboard và số liệu chi phí nằm trong hồ sơ nghiệm thu. [Kiểm thử Phase 6–7](air-quality-pipeline/docs/PHASE-6-7-CHECKLIST.md)

Phase 8 đang hoàn thiện bộ ảnh AWS Console, sơ đồ nộp và hồ sơ cá nhân. Nhóm sẽ lưu bản báo cáo và video, thống nhất thời điểm dọn stack sau demo rồi bổ sung minh chứng. [Phân công Phase 8](air-quality-pipeline/docs/PHASE-8-HANDOFF.md) · [Danh sách ảnh](https://github.com/thiujt/FCAJ-Report/blob/main/SCREENSHOTS.md)

## Bắt đầu

1. Mở [tiến độ dự án](air-quality-pipeline/PROJECT-STATUS.md) và [bảng công việc](air-quality-pipeline/docs/TASK-BOARD.md) để xem người phụ trách và minh chứng.
2. Dùng nhánh riêng để sửa và ghi kết quả kiểm thử trong PR.
3. Trước khi thao tác trên stack AWS chung, kiểm tra lượt triển khai và phạm vi đã được nhóm duyệt.

## Chạy thử trên máy (không cần AWS)

```bash
cd air-quality-pipeline
node --test "tests/**/*.test.mjs"
node scripts/dev-server.mjs --live     # mở http://localhost:5173
```

Yêu cầu: Node.js 22+. Để deploy cần thêm AWS CLI v2 và AWS SAM CLI.

## Quy tắc bảo mật cho cả nhóm

- **Không commit** access key, file `.pem`, `.env`, `samconfig.toml` (đã có trong `.gitignore`).
- Dùng phiên đăng nhập có MFA cho project và thông tin xác thực ngắn hạn.
- Không đưa key/secret vào ảnh chụp màn hình trong báo cáo.
- Xong lab phải chạy `node scripts/cleanup.mjs` để tránh phát sinh chi phí.
