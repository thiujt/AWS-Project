# Tiến độ dự án và bàn giao nhóm

## A. Project Overview

**Vietnam Air Quality Data Pipeline & Public Dashboard** thu thập dữ liệu CAMS theo giờ cho năm thành phố Việt Nam, lưu dữ liệu thô trên S3, phân tích qua Athena và phục vụ dashboard công khai qua CloudFront. Dự án phục vụ Workshop FCAJ.

| Mục | Thông tin |
|---|---|
| Repository | [thiujt/AWS-Project](https://github.com/thiujt/AWS-Project) |
| Kế hoạch | [Master Plan v2.2](../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md) |
| Môi trường | AWS project **Try Catch Finally**, Sydney `ap-southeast-2`, profile `fcaj-workshop`. Kiểm thử mã nguồn tại máy dùng Node.js 22. |
| Cập nhật | 04/12/2026, giờ Việt Nam |
| Nhánh làm việc | `main` (nhánh `phase-1/design-validation` đã merge qua PR #1 và đã xoá). Việc mới làm trên nhánh riêng tạo từ `main`. |
| Mốc mới nhất đã đồng bộ | `main` mới nhất: đã kiểm tra sẵn sàng deploy trên máy của thiujt (xem mục F) |
| **Lượt hiện tại** | **HoangBuuGCS220552**: vẽ sơ đồ draw.io (DRAWIO-01/02). Xong thì thiujt duyệt Phase 1 và deploy. Xem [mục G.0](#g0-lượt-làm-việc-hiện-tại-041226) |

## B. Current Progress

| Phase theo Master Plan | Trạng thái | Milestone |
|---|---|---|
| Phase 0 — Chuẩn bị | **PASS** | Đã nghiệm thu môi trường, quyền theo phạm vi mô phỏng, bảo vệ chi phí và dự toán. [Báo cáo Phase 0](docs/PHASE-0.md) |
| Phase 1 — Thiết kế | **PARTIAL** | Đã kiểm chứng API, khóa hợp đồng dữ liệu v1 và đối chiếu Calculator. Sơ đồ chính thức và phê duyệt milestone còn thiếu. [Báo cáo Phase 1](docs/PHASE-1.md) |
| Phase 2–8 — Ingest đến Workshop | **Chưa bắt đầu** | Repo đã có mã nguồn và SAM cho nhiều thành phần trước cổng P2. Phase 2 chờ duyệt Phase 1, các phase sau theo thứ tự trong Master Plan. |

Phase 1 dùng kiểm thử tại máy và API Open-Meteo công khai. Kết quả AWS từ Phase 0 là xác minh tài khoản và chi phí. Application stack `aqi-pipeline` **chưa triển khai**.

## C. Phase 0 — Infrastructure Preparation

- AWS CLI `2.43.1`, SAM CLI `1.174.1` và profile `fcaj-workshop` được xác nhận trong Region `ap-southeast-2`. STS xác minh đúng project. Các quyền được dùng cho kế hoạch đã được đối chiếu qua IAM Policy Simulator.
- Đăng ký MFA TOTP cho AWS Builder ID đã được xác nhận. Trạng thái MFA của phiên CLI cũ vẫn chưa được xác nhận.
- Budget **$10/tháng** có hai cảnh báo chi phí thực tế **>$5** và **>$10**. Địa chỉ nhận đã xác minh. **Spend Limit $20/tháng** theo Console của chủ dự án.
- Workload estimate Sydney trên AWS Pricing Calculator đã xác minh ở khoảng **$6,21/tháng**. Kết quả thuộc kịch bản tải dự kiến, chưa có bằng chứng Billing của application stack. [Chi tiết dự toán](docs/COST.md) · [Bằng chứng Calculator](docs/phase-0-calculator.json)

## D. Phase 1 — Design Validation

**PARTIAL.** Đã kiểm chứng Open-Meteo cho cả năm thành phố, xác nhận schema JSON Lines và dashboard v1, và chạy thử backfill 90 ngày trong bộ nhớ. `npm test` đạt **34/34**. SAM lint offline đạt. Tài liệu kiến trúc tham chiếu và dự toán Sydney đã được đối chiếu. [Hợp đồng dữ liệu](docs/DATA-CONTRACT.md) · [Kiến trúc](docs/ARCHITECTURE.md) · [Kiểm thử](docs/PHASE-1.md#d-testing)

Còn thiếu bản `.drawio` chính thức do nhóm tự vẽ bằng AWS Architecture Icons, tệp `.xml` xuất từ draw.io, kết quả xác minh sơ đồ và phê duyệt Phase 1.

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
| SAM infrastructure | Có | Lint offline PASS ở Phase 1, build PASS theo Phase 0 | Chưa | Stack ứng dụng chờ phê duyệt riêng. [Hạ tầng](template.yaml) |

## F. What's Next — Việc cần làm tiếp theo

`P0` đến `P3` trong bảng này là mức ưu tiên bàn giao. Tên phase và các cổng nghiệm thu vẫn theo Master Plan. Chi tiết theo dõi ở [TASK-BOARD](docs/TASK-BOARD.md).

| Ưu tiên | Việc | Người phụ trách | Trạng thái | Nghiệm thu và bằng chứng | File liên quan | Phụ thuộc |
|---|---|---|---|---|---|---|
| P0 | Đăng nhập AWS trên máy deploy (`aws login --profile fcaj-workshop --region ap-southeast-2`) | thiujt | **DONE** | 04/12 13:49: STS trả về project **Try Catch Finally**, Budget `fcaj-workshop-monthly` $10 còn, **chưa có CloudFormation stack nào** ở Sydney. `sam validate --lint` và `sam build` đạt trên máy deploy. | [Workshop 5.2](../workshop/content/5-Workshop/5.2-Prerequisite/) | — |
| P1 | Vẽ, xuất và đối chiếu sơ đồ chính thức | **HoangBuuGCS220552** | **TODO — lượt hiện tại** | `.drawio`, `.xml`, PNG cho Workshop 5.1 và ghi nhận review khớp kiến trúc SAM. | [Kiến trúc](docs/ARCHITECTURE.md), [Master Plan](../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md) | — |
| P1 | Nghiệm thu Phase 1 và cho phép deploy | thiujt | BLOCKED | Chủ dự án duyệt milestone. | [PHASE-1](docs/PHASE-1.md) | Sơ đồ chính thức và kết quả review. |
| P1 | Triển khai AWS (Phase 2–5) | thiujt | BLOCKED | Theo [Workshop 5.3 → 5.6](../workshop/content/5-Workshop/): tạo `samconfig.toml` (email cảnh báo), xem change set, rồi stack `CREATE_COMPLETE`, email SNS đã xác nhận, website chạy qua `WebsiteUrl`, backfill 90 ngày, Athena 7 query, alarm gửi được email. Chụp ảnh theo [danh sách 27 ảnh](../workshop/README.md). | [SAM](template.yaml), [scripts](scripts/) | Phê duyệt Phase 1 và email nhận cảnh báo. Đăng nhập đã xong. |
| P2 | Chạy liên tục ≈ 1 tuần, theo dõi alarm và chi phí | Người deploy | BLOCKED | Dashboard cập nhật mỗi giờ; Billing khớp dự toán ~$6,21/tháng. | [COST](docs/COST.md) | Deploy xong. |
| P2 | Hoàn thiện báo cáo Workshop | Cả nhóm | IN PROGRESS | Đủ ảnh, sửa nội dung theo thực tế, viết lại bằng lời của nhóm; mỗi người chép mục 5 vào site Hugo cá nhân. | [Workshop](../workshop/) | Ảnh từ deploy, sơ đồ. |
| P3 | Video demo, cleanup và kiểm tra Billing sau 24–48 giờ | Người deploy | BLOCKED | Video/live demo; `cleanup.mjs` xoá sạch stack; ảnh chứng minh. | [Workshop 5.8](../workshop/content/5-Workshop/5.8-Cleanup/) | Báo cáo đã có đủ ảnh. |

## G. Team Handoff

### G.0 Lượt làm việc hiện tại (04/12/26)

**Người làm tiếp: HoangBuuGCS220552.** Sau đó trả lượt cho thiujt.

1. `git pull` trên `main`, tạo nhánh `phase-1/drawio`.
2. **DRAWIO-01:** tự vẽ kiến trúc trong draw.io bằng AWS Architecture Icons, bám [ARCHITECTURE](docs/ARCHITECTURE.md) và [`template.yaml`](template.yaml). Phải có ranh giới Region Sydney, EventBridge Scheduler → Lambda → S3 (data + web) → CloudFront (OAC) → người dùng, Glue/Athena đọc data bucket, CloudWatch (logs, EMF metrics, 8 alarms, dashboard) → SNS email. Lưu vào `air-quality-pipeline/docs/` (theo cây thư mục trong Master Plan): `architecture.drawio`, `architecture.xml` (File → Export as → XML) và `architecture.png`. Chép PNG sang `workshop/static/images/5-Workshop/5.1-Workshop-overview/architecture.png` (đường dẫn Workshop 5.1 đang dùng).
3. **DRAWIO-02:** đối chiếu từng dịch vụ và luồng trên sơ đồ với `template.yaml`, ghi kết quả (khớp hoặc chỗ đã sửa) vào [PHASE-1](docs/PHASE-1.md).
4. Cập nhật TASK-BOARD (DRAWIO-01/02 → IN REVIEW, kèm link) và mở PR vào `main` để thiujt review.

**Không làm trong lượt này:** không chạy `sam deploy`, `deploy-web`, `backfill` hay tạo tài nguyên AWS. thiujt là người deploy duy nhất của stack `aqi-pipeline` (máy đã đăng nhập và kiểm tra xong). Không commit `samconfig.toml`, key, `.pem`.

**Sau khi PR merge (lượt của thiujt):** duyệt Phase 1 (GATE-01) → tạo `samconfig.toml` với email cảnh báo → xem change set → `sam deploy` → xác nhận email SNS → `deploy-web` → `backfill` → chạy thử hourly → kiểm tra theo Workshop 5.5–5.6 và chụp ảnh.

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

- Bản draw.io và `.xml` chính thức thiếu bằng chứng. Tài liệu kiến trúc hiện tại là tham chiếu để nhóm vẽ và đối chiếu.
- Phiên kiểm thử tại máy chưa chứng minh Scheduler, S3, Athena, CloudWatch/SNS hoặc CloudFront hoạt động trên AWS. Các hạng mục đó chờ deploy được duyệt và bằng chứng chạy thực tế.
- Open-Meteo trả HTTP 200 cho `past_days=93` trong một mẫu, trong khi tài liệu công bố 0–92. Giới hạn ứng dụng vẫn là 92 ngày mỗi lần backfill. [Chi tiết mẫu](docs/PHASE-1.md#d-testing)
- Phase 2 chờ chủ dự án duyệt Phase 1. Triển khai AWS cần duyệt riêng.
- `tests/live-open-meteo.mjs` gọi Internet nên thỉnh thoảng lỗi do mạng (2/3 lần chạy ngày 04/12 lỗi ở bước curl, lần thứ ba đạt toàn bộ). Chạy lại trước khi kết luận là lỗi code.
- Các script mặc định `--profile fcaj-workshop`. Ai đặt tên profile khác phải truyền `--profile <tên>`.
- Template FCAJ chỉ build được với **Hugo 0.134.3** (bản mới bỏ hàm `getJSON` mà template dùng).
- Trên Windows, `aws login --profile fcaj-workshop` có lúc đăng nhập thành công (token nằm trong `~/.aws/login/cache/`) nhưng **không ghi profile** vào `~/.aws/config`, nên `aws configure list-profiles` rỗng và mọi lệnh báo `config profile (fcaj-workshop) could not be found`. Cách sửa: lấy session ARN của lần đăng nhập vừa rồi (lệnh dưới chỉ in ARN, không in key), rồi tạo `~/.aws/config`:

  ```bash
  node -e 'const fs=require("fs"),p=require("path"),d=p.join(require("os").homedir(),".aws","login","cache");const f=fs.readdirSync(d).map(n=>p.join(d,n)).sort((a,b)=>fs.statSync(b).mtimeMs-fs.statSync(a).mtimeMs)[0];console.log(JSON.parse(Buffer.from(JSON.parse(fs.readFileSync(f,"utf8")).idToken.split(".")[1],"base64url")).session_arn)'
  ```

  ```ini
  [profile fcaj-workshop]
  login_session = <ARN in ra ở lệnh trên>
  region = ap-southeast-2
  output = json
  ```

  Sau đó `aws sts get-caller-identity --profile fcaj-workshop` phải trả về đúng project.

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
| 04/12/2026 | Phase 2 (chuẩn bị) | Đăng nhập AWS trên máy deploy, kiểm tra chưa có stack, SAM validate/build đạt; giao lượt draw.io cho HoangBuuGCS220552 | thiujt | Commit bàn giao lượt này |
