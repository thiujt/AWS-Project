# AWS Air Quality Pipeline · Bản duyệt ngày 23/12/2026

[Dashboard](https://d24mmvmp0on6hb.cloudfront.net/) · [Báo cáo FCAJ tiếng Việt](https://d24mmvmp0on6hb.cloudfront.net/workshop/fcaj/vi/index.html) · [English FCAJ report](https://d24mmvmp0on6hb.cloudfront.net/workshop/fcaj/en/index.html) · [Video 05:12](https://d24mmvmp0on6hb.cloudfront.net/workshop/demo.mp4)

**Phase 7 sẵn sàng nghiệm thu.** Phase 8 đã có bản đọc VI/EN, video thuyết minh và [bản tóm tắt nhóm](summary.md). [Bảng tiến độ](../air-quality-pipeline/docs/TASK-BOARD.md) · [Checklist thử nghiệm](../air-quality-pipeline/docs/PHASE-6-7-CHECKLIST.md)

| Nội dung | Kết quả |
|---|---|
| Dashboard | [34/34 địa phương, 0 điểm cũ](static/images/5-Workshop/ui-proof-2026-12-23.json) lúc 22:05 ngày 23/12. Đã cập nhật giao diện và xác nhận 9/9 tệp |
| Lịch chạy | [218/218 khung giờ](static/images/5-Workshop/runs-2026-12-23.json), gồm đủ 168 giờ đầu |
| Athena | 3.060 phân vùng lịch sử, Q1–Q7 chạy thành công. [Q2 và Q3](static/images/5-Workshop/athena-2026-12-23.json) |
| CloudWatch | [Heartbeat đã sửa và áp dụng](static/images/5-Workshop/heartbeat-production-2026-12-17.json). Người nhận xác nhận hai email TEST |
| Chi phí | [Cost Explorer 15–21/12 UTC](static/images/5-Workshop/5.7-Cost-and-security/billing.png) ghi nhận 0,06514 USD toàn tài khoản trước credits. [Cách đối chiếu](../air-quality-pipeline/docs/COST.md#đối-chiếu-ngày-23122026) |

## Sơ đồ kỹ thuật

![Kiến trúc 34 điểm tại Sydney](static/images/5-Workshop/5.1-Workshop-overview/architecture-reference.png)

[Draw.io](static/images/5-Workshop/5.1-Workshop-overview/architecture-reference.drawio) · [XML](static/images/5-Workshop/5.1-Workshop-overview/architecture-reference.xml) · [Ghi chú về bản vẽ](../air-quality-pipeline/docs/ARCHITECTURE.md)

## Hồ sơ để nhóm duyệt

- [Video lưu trên GitHub](demo.mp4) và [lời thoại theo thời gian](DEMO.md). Video dùng ảnh và kết quả đã lưu, giọng đọc tổng hợp tiếng Anh, chú thích tiếng Việt.
- [Nguồn Hugo VI](content/5-Workshop/_index.vi.md) · [English](content/5-Workshop/_index.md) · [Danh mục 24/27 minh chứng](README.md). Chờ sơ đồ nhóm tự hoàn thiện và hai ảnh cleanup production.
- [Stack QA đã dọn](../air-quality-pipeline/docs/phase-6-7-evidence/qa-cleanup-verified.json). Chỉ dọn production khi cả nhóm duyệt sau demo. Cần lưu bản sao hoặc chuyển Workshop sang site cá nhân trước khi gỡ CloudFront. Kiểm tra Billing sau 24–48 giờ.
- Mỗi thành viên đối chiếu hồ sơ cá nhân với [Master Plan §16](../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md) và xác nhận việc nộp trên FCAJ Portal.
