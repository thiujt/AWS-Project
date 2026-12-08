# Phạm vi theo dõi tại 34 tỉnh, thành

Dashboard dùng một điểm đại diện tại mỗi tỉnh, thành theo danh mục cấp tỉnh có hiệu lực từ 01/07/2025. Danh mục gồm 28 tỉnh và sáu thành phố trực thuộc Trung ương, trong đó có Huế. Tọa độ là điểm tham chiếu ở khu vực đô thị. Mỗi giá trị là kết quả mô hình CAMS tại điểm tương ứng. [Quyết định 19/2025/QĐ-TTg và mã 34 tỉnh, thành](https://xaydungchinhsach.chinhphu.vn/bang-danh-muc-va-ma-so-cua-34-tinh-thanh-moi-cac-don-vi-hanh-chinh-cap-xa-moi-11925070418263625.htm) · [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api)

- **Dashboard.** Tìm theo tên tiếng Việt có dấu hoặc không dấu, tên tiếng Anh và tên điểm đại diện. Có thể mở cả 34 thẻ, chọn từ bảng PM2.5 và so sánh diễn biến AQI của hai địa phương. Bản đồ đánh dấu tất cả tọa độ, thể hiện quần đảo Hoàng Sa và Trường Sa theo tọa độ tham chiếu, và ưu tiên nhãn của địa phương đang chọn.
- **Ingest và Athena.** [Danh mục](../src/ingest/locations.json) giữ nguyên năm ID cũ, bổ sung 29 ID và khớp với cấu hình Glue partition projection. Lambda chạy tối đa tám địa phương cùng lúc. Script backfill chia tối đa 30 ngày và tám địa phương mỗi lượt. Cấu trúc JSON v1 và các khóa S3 cũ vẫn đọc được. [Data Contract](DATA-CONTRACT.md)
- **Giám sát.** Chỉ số `CitiesFailed` và `DataAgeMinutes` theo dõi cả 34 điểm. Năm vị trí có cảnh báo AQI tiếp tục phát metric riêng. Dự toán mở rộng tính cả dung lượng dữ liệu và một đợt backfill 90 ngày. [Chi phí tham chiếu tại Sydney](COST.md#kịch-bản-mở-rộng-34-điểm-đại-diện)

## Kiểm tra tại máy ngày 08/12/2026

| Hạng mục | Kết quả |
|---|---|
| CAMS | Phản hồi public Open-Meteo theo tọa độ được đưa qua đường xử lý hourly với lớp lưu trữ giả lập. 34/34 điểm có AQI và mô phỏng ghi 68 phân vùng ngày. Snapshot 09:44 giờ Việt Nam được gắn nhãn **Dữ liệu mẫu**. |
| Node.js | 44/44 test. Kiểm tra đồng bộ mã tỉnh, Glue projection, hai định dạng tìm kiếm, dữ liệu thiếu, tương thích snapshot cũ và giới hạn đồng thời. |
| Chrome | Kiểm tra 320, 375, 768, 1024 và 1440 px. Kiểm tra tìm kiếm, mở toàn bộ danh sách, chạm, bàn phím, hai đường AQI, VI/EN và snapshot cũ. |
| SAM | `sam validate --lint` và `sam build` đạt. Gói Lambda chứa danh mục 34 điểm. |

Từ thư mục `air-quality-pipeline`, chạy `node scripts/dev-server.mjs --port 5175`, sau đó mở [dashboard tại máy](http://localhost:5175/). Thêm `--live` để lấy dữ liệu CAMS hiện tại qua Open-Meteo ở máy có mạng. Chế độ này giữ kết quả trong bộ nhớ, còn snapshot trong Git giữ nguyên. [Điều khoản và hạn mức Open-Meteo](https://open-meteo.com/en/pricing)

Nhánh mở rộng dựa trên [PR giao diện #4](https://github.com/thiujt/AWS-Project/pull/4), còn [PR ingest #3](https://github.com/thiujt/AWS-Project/pull/3) đi theo nhánh riêng. Bản thử tích hợp tại máy đạt 49/49 test sau khi đổi kỳ vọng của test lỗi một raw PUT từ `4` và `9` thành `CITIES.length - 1` và `2 * CITIES.length - 1`. Git còn hai đoạn tài liệu cần ghép khi tích hợp, gồm dòng trạng thái trong README dự án và bảng metric trong Data Contract. Giữ quy tắc `DataAgeMinutes` của PR #3 và phạm vi 34 điểm của nhánh này. Nghiệm thu AWS cần xác minh lịch chạy, số điểm có dữ liệu, Athena, CloudWatch và chi phí thực tế sau khi được duyệt.
