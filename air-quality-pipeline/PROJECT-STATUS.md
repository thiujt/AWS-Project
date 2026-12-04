# Tiến độ dự án và bàn giao nhóm

## A. Project Overview

**Vietnam Air Quality Data Pipeline & Public Dashboard** thu thập dữ liệu CAMS theo giờ cho năm thành phố Việt Nam, lưu dữ liệu thô trên S3, phân tích qua Athena và phục vụ dashboard công khai qua CloudFront. Dự án phục vụ Workshop FCAJ.

| Mục | Thông tin |
|---|---|
| Repository | [thiujt/AWS-Project](https://github.com/thiujt/AWS-Project) |
| Kế hoạch | [Master Plan v2.2](../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md) |
| Môi trường | AWS project **Try Catch Finally**, Sydney `ap-southeast-2`, profile `fcaj-workshop`. Kiểm thử mã nguồn tại máy dùng Node.js 22. |
| Cập nhật | 04/12/2026, giờ Việt Nam |
| Nhánh rà soát | `phase-1/final-review` từ `main` tại `d0edcdd`. Nhánh `phase-1/design-validation` đã merge qua PR #1 và đã xóa khỏi remote. |
| Mốc mới nhất đã đồng bộ | `d0edcdd` gồm kết quả bàn giao, cải tiến dashboard, Workshop và kế hoạch luân phiên của nhóm. [Rà soát cuối Phase 1](docs/PHASE-1.md#h-rà-soát-cuối-phase-1) |
| Cách làm việc | **Luân phiên**: ai giữ lượt thì làm và deploy trên máy của mình; mỗi lúc chỉ **một người** thao tác với stack chung `aqi-pipeline`. **Làm xong phần kỹ thuật trước**, sau đó mới làm draw.io và các báo cáo theo yêu cầu FCAJ. |
| **Lượt hiện tại** | **HoangBuuGCS220552**: deploy và kiểm tra trên AWS (Phase 2–5). Xem [mục G.0](#g0-lượt-làm-việc-hiện-tại-041226) |

## B. Current Progress

| Phase theo Master Plan | Trạng thái | Milestone |
|---|---|---|
| Phase 0 — Chuẩn bị | **PASS** | Đã nghiệm thu môi trường, quyền theo phạm vi mô phỏng, bảo vệ chi phí và dự toán. [Báo cáo Phase 0](docs/PHASE-0.md) |
| Phase 1 — Thiết kế | **PARTIAL** | API, hợp đồng v1, dự toán và bản draw.io/XML kỹ thuật đã kiểm chứng. Chờ nhóm trực tiếp hoàn thiện bản sơ đồ nộp và chủ dự án xác nhận nghiệm thu. [Báo cáo Phase 1](docs/PHASE-1.md) |
| Phase 2–5 — Ingest, lưu trữ, phân tích, giám sát | **Chờ triển khai** | Máy của thiujt đã kiểm tra đăng nhập, `sam validate --lint` và `sam build`. Việc triển khai theo lượt được ghi tại mục F. |
| Phase 6–8 — Vận hành, báo cáo, demo | **Chưa bắt đầu** | Làm sau khi deploy và kiểm tra xong. |

Phase 1 dùng kiểm thử tại máy và API Open-Meteo công khai. Kết quả AWS từ Phase 0 là xác minh tài khoản và chi phí. Application stack `aqi-pipeline` **chưa triển khai**.

## C. Phase 0 — Infrastructure Preparation

- AWS CLI `2.43.1`, SAM CLI `1.174.1` và profile `fcaj-workshop` được xác nhận trong Region `ap-southeast-2`. STS xác minh đúng project. Các quyền được dùng cho kế hoạch đã được đối chiếu qua IAM Policy Simulator.
- Đăng ký MFA TOTP cho AWS Builder ID đã được xác nhận. Trạng thái MFA của phiên CLI cũ vẫn chưa được xác nhận.
- Budget **$10/tháng** có hai cảnh báo chi phí thực tế **>$5** và **>$10**. Địa chỉ nhận đã xác minh. **Spend Limit $20/tháng** theo Console của chủ dự án.
- Workload estimate Sydney trên AWS Pricing Calculator đã xác minh ở khoảng **$6,21/tháng**. Kết quả thuộc kịch bản tải dự kiến, chưa có bằng chứng Billing của application stack. [Chi tiết dự toán](docs/COST.md) · [Bằng chứng Calculator](docs/phase-0-calculator.json)

## D. Phase 1 — Design Validation

**PARTIAL.** Đã kiểm chứng Open-Meteo cho cả năm thành phố và chạy thử backfill 90 ngày trong bộ nhớ. Rà soát cuối bổ sung kiểm tra giờ hợp lệ, chặn ghi backfill thiếu ngày và sửa preview dashboard. `npm.cmd test` đạt **38/38**, SAM lint và build offline đạt. Kiến trúc tham chiếu và dự toán Sydney đã đối chiếu. [Hợp đồng dữ liệu](docs/DATA-CONTRACT.md) · [Kiến trúc](docs/ARCHITECTURE.md) · [Ma trận nghiệm thu](docs/PHASE-1.md#h-rà-soát-cuối-phase-1)

Hai tệp sơ đồ đã mở và sửa thử thành công trong diagrams.net, có ảnh PNG để xem nhanh. Bản nộp FCAJ cần được nhóm trực tiếp hoàn thiện và xác nhận trước khi chuyển trạng thái Phase 1. [Draw.io](docs/architecture.drawio) · [XML](docs/architecture.xml) · [PNG](docs/architecture.png) · [Bằng chứng](docs/PHASE-1.md#i-kiểm-tra-sơ-đồ-và-hồ-sơ-nghiệm-thu)

## E. Technical Status

| Component | Implemented | Tested | Deployed | Notes |
|---|---|---|---|---|
| Open-Meteo client | Có | Mock HTTP/timeout và curl thật cho 5 thành phố | Chưa | Curl gọi trực tiếp API nhà cung cấp. Lambda trên AWS chưa gọi API. [Client](src/ingest/client.mjs) |
| Lambda ingestion | Có | Hourly và backfill trong bộ nhớ, contract, lỗi một phần | Chưa | Chưa xác minh invocation và retries trong AWS. [Handler](src/ingest/app.mjs) |
| S3 data model | Có | JSON Lines, khóa phân vùng và dashboard kiểm thử với storage giả lập | Chưa | Cần xác minh object và bucket policies khi triển khai. [Contract](docs/DATA-CONTRACT.md) |
| EventBridge Scheduler | Có trong SAM | SAM lint offline | Chưa | Chưa quan sát lịch kích hoạt Lambda thực tế. [SAM template](template.yaml) |
| Athena / Glue | Có | SAM lint offline. Chạy SQL trên AWS chưa xác minh. | Chưa | Có bảng projection, workgroup và 7 truy vấn SQL. [Truy vấn](athena/queries/) |
| CloudWatch / SNS | Có | Test EMF và SAM lint offline | Chưa | Chưa có log CloudWatch của ứng dụng hoặc email cảnh báo SNS. [Metrics](src/ingest/metrics.mjs) |
| Web dashboard | Có (giao diện mới 04/12) | Fixture dashboard v1 qua test contract. Kiểm tra trình duyệt Edge 320–1920 px: không tràn ngang, không lỗi CSP/JS; chọn thành phố, so sánh, VI/EN, lỗi + thử lại, dữ liệu cũ, thành phố không có dữ liệu đều đạt. | Chưa | URL công khai và dữ liệu làm mới qua CDN chưa xác minh. Font tự host trong `web/assets/fonts/` (OFL). [Web](web/) |
| Báo cáo Workshop (mục 5) | Bản nháp VI/EN | Build OK với Hugo 0.134.3 và template FCAJ; 16/16 liên kết nội bộ đúng | Không áp dụng | Thiếu 26/27 ảnh chụp từ AWS thật và sơ đồ nhóm tự vẽ. [Workshop](../workshop/) |
| CloudFront | Có trong SAM | SAM lint offline | Chưa | OAC, cache, HTTPS và response headers chờ kiểm thử AWS. [SAM template](template.yaml) |
| SAM infrastructure | Có | Lint và build offline PASS ở đợt rà soát cuối Phase 1 | Chưa | Stack ứng dụng chờ triển khai. [Hạ tầng](template.yaml) |

## F. What's Next — Việc cần làm tiếp theo

`P0` đến `P3` trong bảng này là mức ưu tiên bàn giao. Tên phase và các cổng nghiệm thu vẫn theo Master Plan. Chi tiết theo dõi ở [TASK-BOARD](docs/TASK-BOARD.md).

Thứ tự: **làm xong phần kỹ thuật (P0–P1) rồi mới làm báo cáo (P2–P3)**. Ai giữ lượt thì làm trên máy của mình.

| Ưu tiên | Việc | Người phụ trách | Trạng thái | Nghiệm thu và bằng chứng | File liên quan | Phụ thuộc |
|---|---|---|---|---|---|---|
| — | Đăng nhập AWS và kiểm tra sẵn sàng deploy | thiujt | **DONE** | 04/12 13:49 trên máy thiujt: STS trả về project **Try Catch Finally**, Budget `fcaj-workshop-monthly` $10 còn, **chưa có CloudFormation stack nào** ở Sydney, `sam validate --lint` và `sam build` đạt. | [Workshop 5.2](../workshop/content/5-Workshop/5.2-Prerequisite/) | — |
| — | Cho phép bắt đầu Phase 2 | thiujt | **DONE** | 04/12: chủ dự án cho deploy trước, draw.io làm ở giai đoạn báo cáo. | [PHASE-1](docs/PHASE-1.md) | — |
| P0 | Deploy (Phase 2–4) | Người giữ lượt (hiện tại: **HoangBuuGCS220552**) | **TODO — lượt hiện tại** | Stack `CREATE_COMPLETE`, email SNS đã xác nhận, website chạy qua `WebsiteUrl`, backfill 90 ngày, Scheduler ghi dữ liệu mỗi giờ. Các bước ở [mục G.0](#g0-lượt-làm-việc-hiện-tại-041226). | [SAM](template.yaml), [scripts](scripts/), [Workshop 5.3 – 5.4](../workshop/content/5-Workshop/) | — |
| P0 | Kiểm tra trên AWS thật (Phase 4–5) | Người giữ lượt | TODO | Athena 7 query, logs, EMF metrics, dashboard vận hành, thử alarm và nhận email. | [Workshop 5.5 – 5.6](../workshop/content/5-Workshop/) | Deploy xong |
| P1 | Chạy liên tục ≈ 1 tuần, theo dõi alarm và chi phí | Người giữ lượt | BLOCKED | Dashboard cập nhật mỗi giờ; Billing khớp dự toán ~$6,21/tháng. Sửa lỗi phát sinh nếu có. | [COST](docs/COST.md) | Kiểm tra xong |
| P2 | Vẽ, xuất và đối chiếu sơ đồ draw.io | Cả nhóm | TODO (giai đoạn báo cáo) | `.drawio`, `.xml`, PNG và ghi nhận khớp `template.yaml`. | [Kiến trúc](docs/ARCHITECTURE.md) | Làm sau phần kỹ thuật |
| P2 | Hoàn thiện báo cáo Workshop và các báo cáo FCAJ khác | Cả nhóm | TODO (giai đoạn báo cáo) | Đủ 27 ảnh, sửa nội dung theo thực tế, viết lại bằng lời của nhóm; mỗi người chép mục 5 vào site Hugo cá nhân và tự viết các mục còn lại. | [Workshop](../workshop/) | Phần kỹ thuật xong |
| P3 | Video demo, cleanup và kiểm tra Billing sau 24–48 giờ | Người giữ lượt | BLOCKED | Video/live demo; `cleanup.mjs` xoá sạch stack; ảnh chứng minh. | [Workshop 5.8](../workshop/content/5-Workshop/5.8-Cleanup/) | Báo cáo đã có đủ ảnh |

## G. Team Handoff

### G.0 Lượt làm việc hiện tại (04/12/26)

**Người giữ lượt: HoangBuuGCS220552.** Việc: deploy stack và kiểm tra trên AWS (DEPLOY-01, VERIFY-01). Chưa cần vẽ draw.io hay viết báo cáo. Lệnh chi tiết ở [Workshop 5.3 – 5.6](../workshop/content/5-Workshop/).

1. `git pull` trên `main`, chạy `npm test` trong `air-quality-pipeline/`.
2. Đăng nhập: `aws login --profile fcaj-workshop --region ap-southeast-2`, kiểm tra `aws sts get-caller-identity --profile fcaj-workshop` trả về project Try Catch Finally. Nếu báo không tìm thấy profile, xem mục H.
3. Kiểm tra chưa có ai khác đang deploy: `aws cloudformation describe-stacks --stack-name aqi-pipeline --profile fcaj-workshop --region ap-southeast-2` phải báo stack không tồn tại (lần đầu) hoặc ở trạng thái `*_COMPLETE`.
4. `cp samconfig.toml.example samconfig.toml`, sửa `AlertEmail` thành **email cảnh báo chung cả nhóm đã thống nhất**. Lượt sau ai deploy lại cũng dùng đúng email này, nếu đổi thì SNS sẽ tạo đăng ký mới và phải xác nhận lại.
5. `sam validate --lint` → `sam build` → `sam deploy`. Đọc kỹ change set rồi mới gõ `y`. CloudFront mất khoảng 5–10 phút. Từ đây bắt đầu tính phí (~$6/tháng).
6. Mở email "AWS Notification - Subscription Confirmation" và bấm **Confirm subscription**.
7. `node scripts/deploy-web.mjs` → `node scripts/backfill.mjs` → chạy thử Lambda một lần ở chế độ `hourly` (lệnh ở Workshop 5.4). Mở `WebsiteUrl` (lấy ở Outputs của stack) và kiểm tra dashboard có dữ liệu 5 thành phố.
8. Kiểm tra theo Workshop 5.5 – 5.6: 7 query Athena, log Lambda, metrics `AQIPipeline`, dashboard `aqi-pipeline-ops`, thử alarm bằng `set-alarm-state` và nhận email.
9. **Chụp ảnh ngay khi làm** theo [danh sách 27 ảnh](../workshop/README.md). Một số màn hình chỉ có lúc đó (change set, `CREATE_COMPLETE`, email xác nhận). Che Account ID, lưu trên máy; giai đoạn báo cáo mới đưa vào repo.
10. Trả lượt: cập nhật TASK-BOARD (trạng thái, `WebsiteUrl`, kết quả kiểm tra), mục A và F của tài liệu này (lượt tiếp theo của ai, trạng thái stack), commit qua PR vào `main`.

Không commit `samconfig.toml`, key, `.pem`, `.env`.

### Quy tắc luân phiên

- Ai giữ lượt thì làm trên máy của mình. Người giữ lượt ghi ở mục A.
- Stack `aqi-pipeline` là **dùng chung**. Chỉ người giữ lượt chạy lệnh làm thay đổi AWS (`sam deploy`, `deploy-web`, `backfill`, `set-alarm-state`, `cleanup`). Người khác chỉ xem trên Console hoặc dùng lệnh `describe`/`get`/`list`.
- Mọi thay đổi hạ tầng sửa trong `template.yaml` hoặc `scripts/` rồi deploy lại, không sửa tay trên Console. Như vậy ai deploy lượt sau cũng ra cùng một kết quả.
- `cleanup.mjs` xoá toàn bộ stack và dữ liệu, chỉ chạy khi cả nhóm đã đồng ý (bước cuối dự án).

### G.1 Cách bắt đầu cho thành viên mới

1. Clone repository và kiểm tra nhánh bàn giao.

   ```bash
   git clone https://github.com/thiujt/AWS-Project.git
   cd AWS-Project
   git switch main
   git pull
   ```

   Ai đã clone trước đây và còn nhánh `phase-1/design-validation` thì chuyển về `main`, chạy `git pull` rồi xoá nhánh cũ.

2. Đọc [README](../README.md), [Master Plan v2.2](../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md) và tài liệu này. Đối chiếu trạng thái với [Phase 0](docs/PHASE-0.md) và [Phase 1](docs/PHASE-1.md).
3. Chạy `npm test` trong `air-quality-pipeline/` với Node.js 22. Chạy `node tests/live-open-meteo.mjs` khi cần kiểm lại API công khai. Các lệnh này chạy được với môi trường không có AWS credentials.
4. Chọn task `Unassigned` trong [TASK-BOARD](docs/TASK-BOARD.md), thống nhất người nhận với nhóm và tạo nhánh riêng từ nhánh làm việc mới nhất.
5. Mở PR kèm Task ID, nội dung thay đổi và minh chứng kiểm thử. Thống nhất nhánh đích với nhóm và cập nhật TASK-BOARD cùng PROJECT-STATUS theo kết quả review.

## H. Known Issues & Blockers

- Bản draw.io/XML kỹ thuật đã kiểm chứng. Nhóm cần trực tiếp hoàn thiện bản nộp theo §2.2 của Master Plan. [Kiến trúc](docs/ARCHITECTURE.md)
- Phiên kiểm thử tại máy chưa chứng minh Scheduler, S3, Athena, CloudWatch/SNS hoặc CloudFront hoạt động trên AWS. Các hạng mục đó chờ deploy được duyệt và bằng chứng chạy thực tế.
- Open-Meteo trả HTTP 200 cho `past_days=93` trong một mẫu, trong khi tài liệu công bố 0–92. Giới hạn ứng dụng vẫn là 92 ngày mỗi lần backfill. [Chi tiết mẫu](docs/PHASE-1.md#d-testing)
- Quyết định làm kỹ thuật trước ngày 04/12 được lưu ở mục F. Nghiệm thu Phase 1 vẫn chờ bản sơ đồ do nhóm hoàn thiện và xác nhận của chủ dự án. Đợt rà soát này chỉ thực hiện Phase 1.
- `tests/live-open-meteo.mjs` gọi Internet nên thỉnh thoảng lỗi do mạng (2/3 lần chạy ngày 04/12 lỗi ở bước curl, lần thứ ba đạt toàn bộ). Chạy lại trước khi kết luận là lỗi code.
- Các script mặc định `--profile fcaj-workshop`. Ai đặt tên profile khác phải truyền `--profile <tên>`.
- Template FCAJ chỉ build được với **Hugo 0.134.3** (bản mới bỏ hàm `getJSON` mà template dùng).
- Trên Windows, nếu AWS CLI báo không tìm thấy `fcaj-workshop`, kiểm tra terminal đang chạy với cùng người dùng Windows đã đăng nhập và biến `AWS_CONFIG_FILE` trỏ tới cấu hình dự kiến (mặc định `~/.aws/config`). Liệt kê profile, đăng nhập profile cần dùng và xác minh project trong cùng terminal. Chỉ ghi nhận kết quả đã đối chiếu trong tài liệu chia sẻ. [Hướng dẫn đăng nhập AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sign-in.html) · [Xử lý lỗi đăng nhập](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sign-in-troubleshoot.html)

  ```powershell
  aws configure list-profiles
  aws login --profile fcaj-workshop --region ap-southeast-2
  aws sts get-caller-identity --profile fcaj-workshop --region ap-southeast-2
  ```

## I. Change Log

| Date | Phase | Change | Contributor | Commit/PR |
|---|---|---|---|---|
| 04/12/2026 | Nền repo | Mốc `origin/main` dùng làm gốc nhánh Phase 1 | thiujt | [`fb0bf8e`](https://github.com/thiujt/AWS-Project/commit/fb0bf8e18d74555c7e00cdbe7dd47b93c044c295) |
| 04/12/2026 | Phase 0 | Lưu cấu hình nghiệm thu và minh chứng chia sẻ | Codex | [`9297760`](https://github.com/thiujt/AWS-Project/commit/9297760eab69439661a86fada12d808fae9307d2) |
| 04/12/2026 | Phase 1 | Kiểm chứng Open-Meteo và khóa contract v1 | Codex | [`1bd4b92`](https://github.com/thiujt/AWS-Project/commit/1bd4b92f2882afe1ac3847ffe4a120753937a8bb) |
| 04/12/2026 | Bàn giao | Merge PR #1 (Phase 0 + Phase 1 + tài liệu bàn giao) vào `main` | HoangBuuGCS220552 | [`e3f808a`](https://github.com/thiujt/AWS-Project/commit/e3f808ab4830396c5acd967f5097207528918325) |
| 04/12/2026 | Web | Thiết kế lại giao diện dashboard, font tự host | thiujt | [`a14b7f7`](https://github.com/thiujt/AWS-Project/commit/a14b7f79ccbaee62f9a1273503244e806f65b6ce) |
| 04/12/2026 | Báo cáo | Bản nháp mục 5 – Workshop VI/EN và danh sách ảnh | thiujt | [`e77d0b9`](https://github.com/thiujt/AWS-Project/commit/e77d0b9bc41e0da0134c6405f5f6f04cfce3496b) |
| 04/12/2026 | Kế hoạch | Cập nhật trạng thái và kế hoạch tiếp theo | thiujt | [`851bd34`](https://github.com/thiujt/AWS-Project/commit/851bd34) |
| 04/12/2026 | Phase 2 (chuẩn bị) | Đăng nhập AWS trên máy deploy, kiểm tra chưa có stack, SAM validate/build đạt | thiujt | [`23cb806`](https://github.com/thiujt/AWS-Project/commit/23cb806) |
| 04/12/2026 | Kế hoạch | Làm việc luân phiên, ai giữ lượt thì deploy; làm xong kỹ thuật trước, draw.io và báo cáo sau; cho phép bắt đầu Phase 2; giao lượt deploy cho HoangBuuGCS220552 | thiujt | Commit này |
