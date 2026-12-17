# AWS Air Quality Pipeline — Bản duyệt nhanh

**Cập nhật lúc 00:21 ngày 18/12/2026, giờ Việt Nam.**

[Mở dashboard đang chạy](https://d24mmvmp0on6hb.cloudfront.net/) · [Workshop tiếng Việt](content/5-Workshop/_index.vi.md) · [English Workshop](content/5-Workshop/_index.md) · [PR nghiệm thu kỹ thuật](https://github.com/thiujt/AWS-Project/pull/7)

## Kết quả đã xác minh

| Hạng mục | Kết quả |
| --- | --- |
| Dashboard CloudFront | 34/34 điểm có dữ liệu trong snapshot lúc 00:05 ngày 18/12 |
| Chạy theo lịch | 76/76 lượt tính đến 00:05 ngày 18/12, mỗi lượt ghi 68 tệp và không có điểm lỗi |
| Dữ liệu lịch sử | Đã kiểm kê 3.060 khóa S3 cho 34 điểm trong 90 ngày |
| Heartbeat | Production dùng 9 kỳ 15 phút. Alarm ở `OK` sau lượt đầu kể từ khi cập nhật |
| Hồ sơ Workshop | 23/27 mục có minh chứng, gồm ba mục đối chiếu từ hồ sơ gốc |

[Bằng chứng production](static/images/5-Workshop/heartbeat-production-2026-12-17.json) · [Bằng chứng kiểm kê và cảnh báo](static/images/5-Workshop/verification-alternatives-2026-12-17.json) · [Checklist đầy đủ](README.md)

## Sơ đồ để nhóm duyệt

![Sơ đồ tham chiếu pipeline 34 điểm tại Sydney](static/images/5-Workshop/5.1-Workshop-overview/architecture-reference.png)

[Tệp Draw.io](static/images/5-Workshop/5.1-Workshop-overview/architecture-reference.drawio) · [Bản XML](static/images/5-Workshop/5.1-Workshop-overview/architecture-reference.xml)

## Chi phí giữa kỳ và phần chờ chốt

AWS Budgets ghi nhận **0,13 USD lũy kế tháng của tài khoản** trên Budget **10 USD**. Số liệu lấy lúc **00:21 ngày 18/12**, trước credits và thuế. Mốc đối chiếu Billing sau bảy ngày chạy liên tục là **21:05 ngày 21/12/2026**, giờ Việt Nam. [Bản ghi AWS đã lọc](static/images/5-Workshop/interim-budget-2026-12-18.json)

Bốn mục cần xác nhận cuối gồm sơ đồ nộp, Billing tuần đầu và hai ảnh cleanup. Nhóm chốt sơ đồ từ bộ tệp ở trên và thực hiện cleanup sau demo khi đã có phê duyệt.
