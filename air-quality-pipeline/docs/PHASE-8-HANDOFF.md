# Phân công bàn giao Phase 8

**Đề xuất để hai thành viên xác nhận · 24/12/2026**

Phần kỹ thuật đã có trách nhiệm theo Task Board. `thiujt` phụ trách thiết kế giao diện Sky, bản Workshop ban đầu và duyệt Phase 1. `hoangbuu113` giữ lượt triển khai AWS và có các commit về kiểm thử, tối ưu dashboard và báo cáo. Các mục còn lại trước khi nộp cần người làm, người rà và kết quả cụ thể. [Bảng công việc](TASK-BOARD.md) · [Bản đang chạy](https://d24mmvmp0on6hb.cloudfront.net/)

| Người phụ trách đề xuất | Công việc còn lại | Kết quả cần bàn giao | Người rà |
|---|---|---|---|
| `thiujt` | **DRAWIO-01.** Trực tiếp chỉnh bản kiến trúc nộp theo stack 34 điểm tại Sydney. Đối chiếu Scheduler, Lambda, hai bucket, Glue/Athena, CloudFront OAC và đường cảnh báo. | Ba tệp `.drawio`, `.xml`, `.png` đồng bộ, có commit để cập nhật Workshop 5.1. | `hoangbuu113` |
| `thiujt` | **REPORT-02.** Rà phần Proposal, Workshop 5.1–5.4 và hướng dẫn triển khai bằng mã trên `main`. Chuẩn bị phần giải thích kiến trúc và lý do chọn dịch vụ khi demo. | Rà được các bước bằng SAM và tài liệu, chốt sơ đồ, xác nhận bản tóm tắt nhóm và phần kiến trúc trong demo. | `hoangbuu113` |
| `hoangbuu113` | **REPORT-02, DEMO-01.** Rà Workshop 5.5–5.8, ghép sơ đồ nhóm đã chốt vào hai ngôn ngữ, thử link báo cáo. Trình bày dashboard, Athena, cảnh báo và chi phí trong demo. | Bản VI/EN mở được, minh chứng đối chiếu theo ngày và video/bản demo dễ kiểm tra. | `thiujt` |
| `hoangbuu113` | **CLEANUP-01.** Lưu bản báo cáo và video ngoài stack. Sau demo và khi cả hai đồng ý, kiểm tra lượt thao tác AWS, thực hiện cleanup rồi đối chiếu Billing sau 24–48 giờ. | Minh chứng cleanup production và stack đã xóa. Ghi kết quả kiểm tra Billing. | `thiujt` |

## Phần cá nhân

Mỗi thành viên tự điền hồ sơ sinh viên, Worklog, bài viết, sự kiện, tự đánh giá và góp ý bằng thông tin của mình. Sau khi chốt bản chung, mỗi người đưa phần đã kiểm tra vào site Hugo cá nhân. Đại diện nhóm và thời điểm nộp cùng xác nhận trước khi gửi summary và XML.

## Thứ tự chốt

1. `thiujt` gửi commit sơ đồ để `hoangbuu113` đối chiếu với SAM và cập nhật Workshop.
2. Hai người rà bản VI/EN và chạy demo. [Báo cáo FCAJ](https://d24mmvmp0on6hb.cloudfront.net/workshop/fcaj/vi/index.html) · [Video](https://d24mmvmp0on6hb.cloudfront.net/workshop/demo.mp4)
3. Lưu bản có thể xem sau khi ngừng CloudFront. Cleanup production chỉ thực hiện sau khi hai người xác nhận đã xong demo và sao lưu.

Khi nhận phần việc, cập nhật người phụ trách chính thức và đính kèm PR hoặc minh chứng vào Task Board.
