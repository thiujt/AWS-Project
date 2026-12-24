# Phân công bàn giao Phase 8

**Đề xuất để hai thành viên xác nhận · 24/12/2026**

Phần kỹ thuật đã có trách nhiệm theo Task Board. `thiujt` phụ trách thiết kế giao diện Sky, bản Workshop ban đầu và duyệt Phase 1. `hoangbuu113` giữ lượt triển khai AWS và có các commit về kiểm thử, tối ưu dashboard và báo cáo. Các mục còn lại trước khi nộp cần người làm, người rà và kết quả cụ thể. [Bảng công việc](TASK-BOARD.md) · [Bản đang chạy](https://d24mmvmp0on6hb.cloudfront.net/)

| Người phụ trách đề xuất | Công việc còn lại | Kết quả cần bàn giao | Người rà |
|---|---|---|---|
| `thiujt` | **DRAWIO-01.** Trực tiếp chỉnh bản kiến trúc nộp theo stack 34 điểm tại Sydney. Đối chiếu Scheduler, Lambda, hai bucket, Glue/Athena, CloudFront OAC và đường cảnh báo. | Ba tệp `.drawio`, `.xml`, `.png` đồng bộ, có commit để cập nhật Workshop 5.1. | `hoangbuu113` |
| `thiujt` | **REPORT-02.** Rà phần Proposal, Workshop 5.1–5.4 và hướng dẫn triển khai bằng mã trên `main`. Chuẩn bị phần giải thích kiến trúc và lý do chọn dịch vụ khi demo. | Rà được các bước bằng SAM và tài liệu, chốt sơ đồ, xác nhận bản tóm tắt nhóm và phần kiến trúc trong demo. | `hoangbuu113` |
| `hoangbuu113` | **REPORT-02, DEMO-01.** Rà Workshop 5.5–5.8, ghép sơ đồ nhóm đã chốt vào hai ngôn ngữ, thử link báo cáo. Trình bày dashboard, Athena, cảnh báo và chi phí trong demo. | Bản VI/EN mở được, minh chứng đối chiếu theo ngày và video/bản demo dễ kiểm tra. | `thiujt` |
| `hoangbuu113` | **CONSOLE-01.** Chụp 22 ảnh AWS Console theo [SCREENSHOTS.md](https://github.com/thiujt/FCAJ-Report/blob/main/SCREENSHOTS.md) trên tài khoản AWS của nhóm, che Account ID, trước khi cleanup. | Ảnh đúng tên tệp trong `workshop/static/images/5-Workshop/console/` (PR) hoặc gửi `thiujt` để chèn vào Workshop chung. | `thiujt` |
| `hoangbuu113` | **CLEANUP-01.** Lưu bản báo cáo và video ngoài stack. Sau demo và khi cả hai đồng ý, kiểm tra lượt thao tác AWS, thực hiện cleanup rồi đối chiếu Billing sau 24–48 giờ. | Minh chứng cleanup production và stack đã xóa. Ghi kết quả kiểm tra Billing. | `thiujt` |

## Quyết định đã chốt (24/12/2026)

- **Bản chung Proposal và Workshop** là báo cáo của `thiujt`: [site](https://thiujt.github.io/FCAJ-Report/) · [repo](https://github.com/thiujt/FCAJ-Report). Quy định FCAJ cho phép các thành viên dùng cùng nội dung nhóm cho hai phần này. Mỗi người chép Proposal và Workshop từ repo đó vào site cá nhân; góp ý hoặc số liệu mới gửi qua issue/PR ở repo báo cáo để hai bản luôn giống nhau.
- **Phần cá nhân** (Worklog, Events, Self-evaluation, Sharing and Feedback) mỗi người tự viết theo đúng quá trình của mình, không được giống hoàn toàn nhau. **Blog** là bài cá nhân: chỉ người đăng và được duyệt mới được cộng điểm.
- **Ảnh AWS Console** là phần chung còn thiếu (barem trừ 0,3 điểm mỗi phần Workshop thiếu ảnh Console). Xem CONSOLE-01 ở bảng trên.
- **Báo cáo phải nằm ngoài stack:** mỗi người đưa site Hugo cá nhân lên GitHub Pages trước khi cleanup, vì CloudFront ngừng sau khi xoá stack.
- **Trang Giới thiệu của dashboard** đã bỏ nút "Xem báo cáo Workshop" trên `main` (báo cáo nộp riêng qua FCAJ Portal). Người giữ lượt chạy `node scripts/deploy-web.mjs` để cập nhật production.
- Kiểm tra Billing 24–48 giờ sau cleanup diễn ra sau hạn nộp 31/12, nên không đưa vào báo cáo; chỉ là bước kiểm tra trên tài khoản.

## Đồng bộ báo cáo cá nhân với bản chung

Đối chiếu ngày 24/12 giữa báo cáo trên nhánh `docs/workshop-report-draft` và bản chung. Mỗi người cần sửa site Hugo cá nhân của mình cho khớp:

| Mục | Bản chung | Việc cần làm |
|---|---|---|
| Tên nhóm | **nice** ("Try Catch Finally" chỉ là tên project trên tài khoản AWS) | Sửa trang chủ và `summary.md` |
| Proposal | 8 mục: tóm tắt, vấn đề, mục tiêu và phạm vi, kiến trúc, timeline, dự toán từng dịch vụ, rủi ro, kết quả mong đợi | Chép `content/2-Proposal/` từ [repo báo cáo](https://github.com/thiujt/FCAJ-Report) |
| Workshop | 11 trang 5.1–5.11, có mục "Kiểm tra trên AWS Console", quyền IAM, tối ưu chi phí, Demo, Sự cố | Chép `content/5-Workshop/`, `static/images/5-Workshop/` và `layouts/shortcodes/console.html` (shortcode hiện ảnh Console khi có tệp) |
| Nơi đăng | GitHub Pages, không phụ thuộc stack | Đưa site lên GitHub Pages trước cleanup; link video dùng bản trên GitHub ghim theo commit |
| `summary.md` của nhóm | Dẫn tới bản chung và GitHub | Đổi các link CloudFront sang GitHub Pages/GitHub; cập nhật XML khi DRAWIO-01 xong |
| Tự đánh giá | Đúng 8 tiêu chí theo quy định, mức Tốt/Khá/Trung bình kèm nhận xét | Dùng cùng bộ tiêu chí, nội dung tự viết |

Worklog, Events, Self-evaluation và Sharing and Feedback vẫn do mỗi người tự viết, không được giống hoàn toàn nhau.

## Phần cá nhân

Mỗi thành viên tự điền hồ sơ sinh viên, Worklog, bài viết, sự kiện, tự đánh giá và góp ý bằng thông tin của mình. Sau khi chốt bản chung, mỗi người đưa phần đã kiểm tra vào site Hugo cá nhân. Đại diện nhóm và thời điểm nộp cùng xác nhận trước khi gửi summary và XML.

## Thứ tự chốt

1. `thiujt` gửi commit sơ đồ để `hoangbuu113` đối chiếu với SAM và cập nhật Workshop.
2. Hai người rà bản VI/EN và chạy demo. [Báo cáo chung](https://thiujt.github.io/FCAJ-Report/) · [Video](https://github.com/thiujt/AWS-Project/blob/ddb9591e143b94d0f075a0b7a0f035bc6e8b55cb/workshop/demo.mp4)
3. Lưu bản có thể xem sau khi ngừng CloudFront. Cleanup production chỉ thực hiện sau khi hai người xác nhận đã xong demo và sao lưu.

Khi nhận phần việc, cập nhật người phụ trách chính thức và đính kèm PR hoặc minh chứng vào Task Board.
