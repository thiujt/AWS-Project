# Phase 1 — Thiết kế và kiểm chứng

## A. GitHub Repository

- Repository [thiujt/AWS-Project](https://github.com/thiujt/AWS-Project), dự án trong `air-quality-pipeline/`.
- Nhánh `phase-1/design-validation` tạo từ `origin/main` tại `fb0bf8e18d74555c7e00cdbe7dd47b93c044c295`. Commit thay thế trên GitHub có cùng cây mã nguồn với bản checkout trước đó `77d988d`.
- Phạm vi lấy từ [Master Plan v2.2](../../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md), mục 2, 3, 7, 10 và 17. Repo dùng [DATA-CONTRACT.md](DATA-CONTRACT.md) làm đặc tả dữ liệu.
- Commit `9297760eab69439661a86fada12d808fae9307d2` đưa kết quả Phase 0 đã nghiệm thu vào nhánh với bản bằng chứng phù hợp để chia sẻ. [Báo cáo Phase 0](PHASE-0.md)

## B. Phase 1 Scope

| Yêu cầu Phase 1 trong Master Plan | Trạng thái và bằng chứng |
|---|---|
| Kiểm chứng Open-Meteo thật bằng curl | **PASS.** Đã kiểm tra cấu hình hourly và 90 ngày cho cả năm thành phố, kèm mẫu lịch sử và kiểm tra biên `past_days`. |
| Chốt schema và contract dashboard | **PASS.** Khóa hợp đồng v1 dựa trên dữ liệu phát ra từ Lambda, đối chiếu bảng Glue/Athena và web reader. Hai bài test kiểm tra JSON Lines và dashboard v1, gồm trường hợp dữ liệu không khả dụng. |
| Vẽ draw.io | **PASS kỹ thuật.** Có tệp `.drawio`, `.xml` và PNG, đã xác minh mở và chỉnh sửa trong diagrams.net. **UNVERIFIED** cho bản nộp chính thức theo yêu cầu nhóm tự vẽ ở mục 2.2. [Kiến trúc](ARCHITECTURE.md) · [Bằng chứng](#i-kiểm-tra-sơ-đồ-và-hồ-sơ-nghiệm-thu) |
| AWS Pricing Calculator | **PASS từ Phase 0.** Workload estimate Sydney đã được lưu và xác minh với 17 dòng `VALID`, khoảng **$6,21/tháng**. Phase 1 đối chiếu bằng chứng đã lưu với mô hình và thông số SAM, không tạo thêm dự toán. [Dự toán](COST.md) · [Bằng chứng Calculator](phase-0-calculator.json) |

## C. Implementation

| Tệp | Thay đổi |
|---|---|
| `tests/live-open-meteo.mjs` | Kịch bản curl chạy chủ động cho các URL do client hiện tại tạo. Phản hồi thật được đưa vào hàm ingest với bộ lưu trữ trong bộ nhớ. |
| `tests/contract.test.mjs`, `tests/client.test.mjs` | Kiểm tra wire format của Lambda và fixture web, cùng hành vi thử lại một lần khi HTTP 429. |
| `docs/DATA-CONTRACT.md` | Chốt tên trường, kiểu dữ liệu, charset, quy tắc null/stale, phân vùng Athena và cách tính tuổi dữ liệu. |
| `docs/ARCHITECTURE.md`, `docs/PHASE-1.md` | Tham chiếu sơ đồ cho bản vẽ của nhóm, minh chứng và đối chiếu sai khác. |
| `README.md`, `air-quality-pipeline/README.md`, Master Plan | Liên kết kết quả Phase 1, hướng dẫn chạy lại và đồng bộ tên tệp dashboard với hợp đồng v2.2. |

Đợt bàn giao qua PR #1 chỉ cập nhật kiểm thử và tài liệu. Các sửa lỗi của đợt rà soát cuối nằm ở [mục H](#h-rà-soát-cuối-phase-1). Giới hạn ứng dụng là tối đa 92 ngày cho mỗi lần gọi backfill, còn script vận hành chia khoảng theo 30 ngày. Đồng hồ phân vùng và dữ liệu hiển thị dùng giờ Việt Nam với hạ tầng dự kiến tại Sydney.

### Sai khác đã ghi nhận

| Nguồn | Đối chiếu |
|---|---|
| Mục 2.2 và video dùng `latest.json`/`summary-7d.json` của v2.0 | Đã đồng bộ tài liệu theo contract v2.2 và mã nguồn đang dùng một `data/dashboard.json`. |
| Mô tả `past_days` tối đa 92 | Tài liệu nhà cung cấp ghi 0–92. Curl với 93 ở Hà Nội vẫn trả dữ liệu đủ ở lần kiểm tra này. Đây là quan sát ngoài phạm vi công bố. Ứng dụng tiếp tục tôn trọng giới hạn của Master Plan. [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) |
| Mục 5 và roadmap có mô tả 7 alarms, heartbeat 1 period, `RecordsWritten` và các tên `.py` | SAM hiện có 8 alarms, heartbeat 2/2 period một giờ, các EMF `USAQI`, `CitiesFailed`, `DataAgeMinutes`, cùng runtime và tests Node.js. Giữ các hành vi hiện tại và ghi nhận để nhóm đối chiếu khi nghiệm thu phase liên quan. |
| Mục 2.3 nói lỗi ghi S3 làm invocation thất bại | Lỗi ghi raw của một thành phố hiện được cô lập vào `CitiesFailed` và các thành phố khác tiếp tục. Lỗi ghi dashboard hoặc thất bại cả năm thành phố làm invocation thất bại. Nghiệm thu lỗi S3 thực tế thuộc phase triển khai. |
| Một bản ghi thô cho mỗi giờ và cửa sổ 7 ngày | Writer kiểm tra giờ hợp lệ và duy nhất trước khi đếm dữ liệu. Dashboard v1 lưu tối đa 168 bản ghi mới nhất. Nếu nguồn thiếu giờ, phạm vi thời gian được phủ có thể dài hơn bảy ngày. |
| Mục 9 ghi Codex review read-only | Yêu cầu rà soát cuối Phase 1 cho phép sửa lỗi trong phạm vi, cập nhật kiểm thử và tài liệu. |

## D. Testing

Chạy từ `air-quality-pipeline/` với Node.js 22. Lệnh kiểm chứng mạng chỉ gửi yêu cầu tới API công khai được cấu hình trong client.

```powershell
npm.cmd test
node tests/live-open-meteo.mjs
sam validate --lint --profile fcaj-workshop --region ap-southeast-2
```

Đợt bàn giao PR #1 có **34/34** test PASS. Đợt rà soát cuối có **38/38** test PASS với Node.js 22.16.0, cùng `sam validate --lint` và `sam build` offline PASS. Lệnh curl chạy lúc **11:31:39 ngày 04/12/2026** theo giờ Việt Nam với các kết quả sau.

| Phép thử curl | HTTP | Phản hồi |
|---|---:|---|
| `past_days=7`, `forecast_days=1` ở `hcm`, `hanoi`, `danang`, `cantho`, `haiphong` | 200 cho cả 5 | Mỗi thành phố 192 giờ, từ `2026-11-27T00:00` đến `2026-12-04T23:00`. |
| `start_date=2026-09-04`, `end_date=2026-12-02` ở cả 5 thành phố | 200 cho cả 5 | Mỗi thành phố 2.160 giờ. |
| Hà Nội `2025-01-01` đến `2025-01-02` | 200 | 48 giờ, kiểm chứng được mốc khởi đầu projection ở điểm lấy mẫu. |
| Hà Nội `2026-08-05` đến `2026-12-02` | 200 | Khoảng ngày tường minh 120 ngày, 2.880 giờ. |
| Hà Nội `past_days=92`, `forecast_days=1` | 200 | 2.232 giờ, gồm ngày hiện tại. |
| Hà Nội `past_days=93`, `forecast_days=1` | 200 | 2.256 giờ, vượt mức `past_days` được công bố. |

Tất cả phản hồi HTTP 200 có `timezone=Asia/Ho_Chi_Minh`, `utc_offset_seconds=25200`, đủ bảy mảng chỉ số khớp trục thời gian và `us_aqi` dạng số trong mẫu. Khi chạy ingest tại máy bằng các phản hồi đó, hourly ghi **10 đối tượng thô + 1 dashboard v1**, lọc các giờ sau giờ hiện tại. Backfill ở bộ nhớ ghi **450 phân vùng × 24 giờ** trong một lần gọi handler theo phạm vi đã kiểm tra.

**Giới hạn kiểm chứng.** Các kết quả là mẫu tại thời điểm gọi, gồm một thành phố cho khảo sát mốc năm 2025, khoảng 120 ngày và biên `past_days`. Hạn mức Open-Access là thông tin nhà cung cấp, hiện công bố 600/phút, 5.000/giờ và 10.000/ngày. Khoảng truy vấn dài có thể được tính thành nhiều lượt. Retry HTTP 429 được kiểm thử bằng mock. Ngưỡng throttling thực tế, scheduler, thao tác S3/Glue/Athena trên AWS và tải CloudFront vẫn **UNVERIFIED** ở Phase 1. [Hạn mức Open-Meteo](https://open-meteo.com/en/pricing)

## E. Security & Cost

- Đối chiếu tĩnh SAM cho thấy hai bucket private, quyền OAC gắn distribution, và role Lambda giới hạn các khóa S3 theo mẫu đã định. Hiệu lực IAM khi triển khai thuộc kiểm thử trên AWS sau phê duyệt.
- Phase 1 chạy curl công khai, kiểm thử local và SAM lint offline. Budget, IAM, MFA, Spend Limit, Advanced Features và tài nguyên AWS giữ nguyên trong Phase 1. Dự toán và các mức chi phí so sánh kế thừa từ Phase 0.
- Commit Phase 0 giữ kết luận nghiệm thu và dự toán. Bản gốc tại máy giữ số dư, giá trị Billing và ID ước tính riêng. Nội dung chia sẻ đã loại các chi tiết đó cùng địa chỉ nhận email. Tệp credentials, `.env`, `samconfig.toml` thật và thư mục `tmp/` nằm ngoài commit.

## F. Acceptance

> **Cập nhật 04/12/2026: APPROVED.** Chủ dự án (thiujt) đã merge PR #2, duyệt Phase 1 với bản sơ đồ kỹ thuật đã kiểm chứng và cho phép triển khai P2. Bản sơ đồ nộp FCAJ do nhóm tự chỉnh ở giai đoạn báo cáo (DRAWIO-01). Các đoạn bên dưới giữ nguyên kết luận lúc rà soát.

**PARTIAL.** Kiểm chứng API, contract v1, dự toán, kiểm thử hồi quy và kiểm tra kỹ thuật sơ đồ đều đạt. Nhóm cần trực tiếp hoàn thiện và xác nhận bản sơ đồ nộp theo §2.2 trước khi chuyển sang `READY FOR ACCEPTANCE`. [Kiểm tra sơ đồ và hồ sơ nghiệm thu](#i-kiểm-tra-sơ-đồ-và-hồ-sơ-nghiệm-thu)

## G. Next Phase

Theo §10, **P2 — Ingest** gồm Lambda, data bucket, Scheduler và unit tests. Nghiệm thu yêu cầu dữ liệu thật theo giờ của năm thành phố xuất hiện trong các phân vùng S3. P2 chờ chủ dự án nghiệm thu Phase 1 và phê duyệt triển khai riêng. [Checklist xác minh quyền, chi phí, kiểm thử và rollback](PHASE-2-CHECKLIST.md)

## H. Rà soát cuối Phase 1

Mục này ghi lại đợt rà soát ban đầu tại commit `ada8ed8`. [Mục I](#i-kiểm-tra-sơ-đồ-và-hồ-sơ-nghiệm-thu) ghi kết quả kiểm tra sơ đồ sau khi bổ sung tệp.

Ngày 04/12/2026, [PR #1](https://github.com/thiujt/AWS-Project/pull/1) đã merge qua `e3f808a` và nhánh `phase-1/design-validation` đã xóa từ remote. Nhánh `phase-1/final-review` lấy từ `main` tại [`d0edcdd`](https://github.com/thiujt/AWS-Project/commit/d0edcdddaa8d528b682759d59e13fa35e91f4635), giữ toàn bộ lịch sử của nhóm. Ba tệp bằng chứng Phase 0 gốc được giữ trong bản làm việc ban đầu.

| Đóng góp sau `ee48137` | Kết quả đối chiếu |
|---|---|
| HoangBuuGCS220552 · `e3f808a` | Hoàn tất merge bàn giao Phase 0 và Phase 1 qua PR #1. |
| thiujt · `a14b7f7` | Giao diện dashboard mới và font tự host. Fixture và web tiếp tục dùng `data/dashboard.json` v1. Máy chủ preview tại máy cần bổ sung kiểu MIME cho font và xử lý lỗi tải dashboard. |
| thiujt · `e77d0b9` | Bản nháp Workshop VI/EN và một ảnh dashboard tại máy. Nhóm ghi nhận build Hugo 0.134.3. Ảnh các bước trên AWS thật và sơ đồ còn thiếu, thuộc hạng mục báo cáo. |
| thiujt · `851bd34`, `23cb806`, `d0edcdd` | Đồng bộ tiến độ, ghi nhận kiểm tra sẵn sàng trên máy thiujt và bàn giao triển khai theo lượt. Quyết định xếp sơ đồ vào giai đoạn báo cáo vẫn để ngỏ tiêu chí sơ đồ của Phase 1. |

| Tiêu chí | Trạng thái | Bằng chứng |
|---|---|---|
| §2.1–2.2 · Dịch vụ, luồng dữ liệu, quyền và ranh giới Sydney | **PASS** khi đối chiếu tĩnh | Scheduler → Lambda → Open-Meteo/S3, Glue/Athena, CloudWatch/SNS, CloudFront/OAC và policy khớp [tài liệu tham chiếu](ARCHITECTURE.md) và [SAM](../template.yaml). |
| §2.2, §10, §14 · Sơ đồ chính thức và tệp XML | **UNVERIFIED** | `docs/architecture.drawio` và `docs/architecture.xml` vắng mặt trên GitHub ở mốc rà soát. Chưa thể mở trong diagrams.net hoặc đối chiếu bản vẽ chính thức. [DRAWIO-01 / DRAWIO-02](TASK-BOARD.md) |
| §2.3–2.4, §10, §17 · Open-Meteo hourly và lịch sử | **PASS** | Dùng bằng chứng curl ở mục D cho cả năm thành phố. Timeout, HTTP 429/5xx, retry, lỗi một phần và mốc backfill 92 ngày có kiểm thử tại máy. Không gửi thêm request live trong đợt rà soát cuối. [Client tests](../tests/client.test.mjs) |
| §3, §10 · JSON Lines, phân vùng, Athena, dashboard v1 | **PASS** cho đối chiếu định dạng | Lambda, Glue, SQL và web fixture dùng các trường của contract v1. Tệp `data/dashboard.json` và hành vi lỗi/khôi phục của preview có kiểm thử. [Contract](DATA-CONTRACT.md) · [Contract tests](../tests/contract.test.mjs) |
| §7, §10 · Dự toán Sydney | **PASS** | Dự toán Phase 0 có 17 dòng `VALID` và làm tròn **$6,21/tháng**. SAM và giả định tính phí không đổi trong đợt này. [COST](COST.md) · [Dữ liệu Calculator](phase-0-calculator.json) |
| §6, §11 · Bảo mật và kiểm thử | **PASS** trong phạm vi tại máy | 38/38 Node tests, SAM lint và build offline, 147 liên kết Markdown nội bộ hợp lệ. Rà soát 66 phiên bản tệp văn bản theo mẫu credentials, ID tài khoản và email. Các địa chỉ khớp mẫu thuộc miền ví dụ. [Phase 0](PHASE-0.md) giữ bằng chứng STS/IAM và MFA đăng ký trước đó. |
| §10–11 · Chạy trên AWS | **UNVERIFIED** | Hoạt động thực của Scheduler, S3, Athena, CloudWatch/SNS và CloudFront chờ kiểm thử trên AWS sau phê duyệt. |

| Mức độ | Sửa lỗi và kiểm thử hồi quy |
|---|---|
| P1 | `transform.mjs` từ chối ngày không hợp lệ, mốc lệch giờ và bản ghi trùng giờ qua ngưỡng lọc. Hai test bao phủ trường hợp thời gian lỗi và trùng. |
| P1 | Backfill kiểm tra đủ 24 giờ mỗi ngày trước khi ghi bất kỳ partition nào của thành phố đó. Test xác minh partition đã có được giữ, thành phố khác vẫn chạy và giá trị null riêng lẻ hợp lệ. |
| P2 | Preview trả `font/woff2` và phản hồi lỗi khi fixture thiếu, sau đó phục hồi khi có lại tệp. Một test HTTP tại máy bao phủ cả hai hành vi. |
| P2 | Hướng dẫn đăng nhập Windows dùng lệnh AWS CLI và kiểm tra profile thay cho việc đọc token trong cache. |

Giới hạn còn lại gồm cửa sổ dashboard v1 tính theo tối đa 168 bản ghi, hạn mức Open-Meteo thực tế và các phép thử AWS. Workshop còn 26 ảnh chờ tạo theo danh sách, gồm ảnh sơ đồ. Dự toán, cấu hình AWS và các biện pháp bảo vệ chi phí tiếp tục theo báo cáo Phase 0. Kết luận đợt rà soát là **PARTIAL** theo mục F.

## I. Kiểm tra sơ đồ và hồ sơ nghiệm thu

Đã fetch và kiểm tra toàn bộ nhánh cục bộ, nhánh remote và [PR #2](https://github.com/thiujt/AWS-Project/pull/2). Trước bổ sung sơ đồ, `main` ở `d0edcdd` và nhánh review ở `ada8ed8`. Không có commit mới của thành viên hoặc tệp kiến trúc chỉnh sửa được. [So sánh các tệp của PR](https://github.com/thiujt/AWS-Project/pull/2/files)

Bản vẽ chuyển thể sơ đồ luồng của nhóm trong §2.2, bố trí lại và đối chiếu với SAM. Đã mở riêng `.drawio` và `.xml` trong diagrams.net, thấy đủ 10 biểu tượng AWS, sửa thử một nhãn và xác minh thay đổi đi vào mô hình XML. PNG được xuất từ kết quả render của editor. Bản trong repo giữ nội dung nhãn gốc. [Draw.io](architecture.drawio) · [XML](architecture.xml) · [PNG](architecture.png)

| Tiêu chí §10 | Kết quả |
|---|---|
| Kiểm chứng API | **PASS.** Dùng kết quả curl cho năm thành phố tại [mục D](#d-testing). Đợt này chạy lại test mock HTTP 429, retry và timeout. |
| Chốt schema và Data Contract v1 | **PASS.** Các test contract, backfill, ngày sai và giờ trùng đều đạt. [Data Contract](DATA-CONTRACT.md) |
| Vẽ draw.io và xuất XML | **PASS kỹ thuật.** Tệp mở và sửa được, có AWS Icons, đúng luồng Scheduler/Lambda, Open-Meteo, hai S3 bucket, Glue/Athena, CloudWatch/SNS, CloudFront/OAC và IAM. CloudFront và IAM đặt ngoài Region Sydney. [Đối chiếu sơ đồ với SAM](ARCHITECTURE.md) |
| Bản nộp do nhóm tự vẽ | **UNVERIFIED.** Nhóm cần trực tiếp hoàn thiện và xác nhận bản nộp theo §2.2. |
| Pricing Calculator | **PASS.** SAM và giả định tải giữ nguyên. Dự toán Sydney **$6,21/tháng**. [COST](COST.md) |
| Kiểm thử hồi quy | **PASS.** 38 PASS, 0 FAIL, SAM lint và build offline đạt. Hai tệp nguồn giống nhau và hợp lệ, mỗi tệp có 60 phần tử và 14 kết nối. 170 liên kết Markdown nội bộ hợp lệ. Kiểm tra diff và quét mẫu dữ liệu nhạy cảm đạt. |
| Hoạt động AWS thực tế | **UNVERIFIED.** Kiểm thử thuộc các phase triển khai, chưa thực hiện trong đợt này. |

Sơ đồ thể hiện thiết kế trước triển khai. Budget **$10**, Spend Limit **$20**, IAM/MFA và Advanced Features giữ nguyên. Trước P2, chủ dự án cần xác nhận nghiệm thu Phase 1 và phê duyệt triển khai riêng. Chi phí thực tế phụ thuộc vào tải và các mức sử dụng trong [dự toán](COST.md).

## J. Kiểm tra xác nhận của nhóm

Sau `git fetch --all --prune` ngày 04/12/2026, `main` vẫn ở `d0edcdd` và nhánh `phase-1/final-review` trước cập nhật checklist vẫn ở [`9402784`](https://github.com/thiujt/AWS-Project/commit/9402784641a4079b578c53a8dcbf874e0873f6ff). Ba tệp kiến trúc giữ cùng nội dung đã kiểm tra trên diagrams.net. [PR #2](https://github.com/thiujt/AWS-Project/pull/2) đang mở ở trạng thái Draft và chưa có review, bình luận hoặc commit khác ghi nhận bản chốt của nhóm.

Đối chiếu lại 14 kết nối trong XML với Master Plan, SAM và contract v1. Hai test hợp đồng dữ liệu đều PASS, 193 liên kết nội bộ hợp lệ, `git diff --check` và quét mẫu bí mật đạt. Đợt này chỉ thay đổi tài liệu, nên kết quả 38/38 Node tests và SAM lint/build ở mục I tiếp tục là mốc cho cùng mã ứng dụng.

**Phase 1 vẫn PARTIAL.** Nhóm cần trực tiếp hoàn thiện bản draw.io theo §2.2, xuất lại XML và PNG đồng bộ, rồi xác nhận trên PR #2 cả ba tệp ở một SHA cụ thể. Kiểm tra phần sơ đồ thay đổi trước khi ghi `READY FOR ACCEPTANCE`. Chủ dự án xác nhận riêng trước khi ghi `APPROVED`. Checklist P2 đã chuẩn bị, còn việc triển khai và các phép thử AWS chờ phê duyệt. [Checklist P2](PHASE-2-CHECKLIST.md)
