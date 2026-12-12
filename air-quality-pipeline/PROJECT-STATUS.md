# Tiến độ dự án và bàn giao nhóm

**Tinh chỉnh giao diện Sky · Đang review.** Nhánh `ui/sky-ux-polish` dựa trên `main` tại `99f5fea` và bổ sung đổi nhanh địa phương, cửa sổ thời gian của biểu đồ và bố cục mobile. [Ảnh trước/sau và kết quả kiểm thử](docs/UI-SKY-REVIEW.md)

**Mở rộng dashboard · 08/12/2026.** Mã nguồn đã hỗ trợ 34 điểm đại diện và có bản mẫu CAMS kiểm thử tại máy. Baseline Phase 0/1 và các mốc AWS bên dưới ghi lại phạm vi đã nghiệm thu. [Phạm vi và kiểm thử mở rộng](docs/VIETNAM-COVERAGE.md)

## A. Project Overview

**Vietnam Air Quality Data Pipeline & Public Dashboard** thu thập dữ liệu CAMS theo giờ cho năm thành phố Việt Nam, lưu dữ liệu thô trên S3, phân tích qua Athena và phục vụ dashboard công khai qua CloudFront. Dự án phục vụ Workshop FCAJ.

| Mục | Thông tin |
|---|---|
| Repository | [thiujt/AWS-Project](https://github.com/thiujt/AWS-Project) |
| Kế hoạch | [Master Plan v2.2](../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md) |
| Môi trường | AWS project **Try Catch Finally**, Sydney `ap-southeast-2`, profile `fcaj-workshop`. Kiểm thử mã nguồn tại máy dùng Node.js 22. |
| Cập nhật | 04/12/2026, giờ Việt Nam |
| Nhánh làm việc | `phase-2/ingest` lấy từ `main` tại `8e1198e`. PR #1 và PR #2 đã merge. [Hồ sơ Phase 2](docs/PHASE-2.md) |
| Mốc mới nhất đã đồng bộ | `dcd7fde` (PR #2: rà soát cuối Phase 1, sơ đồ kỹ thuật, checklist P2) và commit duyệt Phase 1 ngày 04/12. [Rà soát cuối Phase 1](docs/PHASE-1.md#h-rà-soát-cuối-phase-1) |
| Cách làm việc | **Luân phiên**: ai giữ lượt thì làm và deploy trên máy của mình; mỗi lúc chỉ **một người** thao tác với stack chung `aqi-pipeline`. **Làm xong phần kỹ thuật trước**, sau đó mới làm draw.io và các báo cáo theo yêu cầu FCAJ. |
| **Lượt hiện tại** | **hoangbuu113**, nhận lúc 08/12/2026 10:16 (giờ Việt Nam; chủ dự án thiujt nhận giúp). Việc: deploy và nghiệm thu P2 trên máy hoangbuu113. Lúc nhận chưa kiểm tra được stack `aqi-pipeline` vì phiên AWS trên máy thiujt đã hết hạn, nên người giữ lượt chạy bước 2 [mục G.0](#g0-lượt-làm-việc-hiện-tại-041226) **trước khi** deploy. |

## B. Current Progress

| Phase theo Master Plan | Trạng thái | Milestone |
|---|---|---|
| Phase 0 — Chuẩn bị | **PASS** | Đã nghiệm thu môi trường, quyền theo phạm vi mô phỏng, bảo vệ chi phí và dự toán. [Báo cáo Phase 0](docs/PHASE-0.md) |
| Phase 1 — Thiết kế | **APPROVED** (chủ dự án duyệt 04/12) | API, hợp đồng v1, dự toán và bản draw.io/XML kỹ thuật đã kiểm chứng. Bản sơ đồ nộp FCAJ do nhóm tự chỉnh ở giai đoạn báo cáo. [Báo cáo Phase 1](docs/PHASE-1.md) |
| Phase 2 — Ingest | **DEPLOYMENT PENDING** | 43/43 tests và SAM lint/build offline đạt. AWS preflight đọc đã thực hiện. Gate A và Gate B chờ phê duyệt riêng. [Rà soát cổng triển khai](docs/PHASE-2-DEPLOYMENT-GATE.md) · [Checklist P2](docs/PHASE-2-CHECKLIST.md) |
| Phase 3–5 — Backfill, phân tích, giám sát | **Chờ kiểm thử AWS** | Theo dõi sau khi hoàn thành triển khai và nghiệm thu ingest. |
| Phase 6–8 — Vận hành, báo cáo, demo | **Chưa bắt đầu** | Làm sau khi deploy và kiểm tra xong. |

Phase 1 dùng kiểm thử tại máy và API Open-Meteo công khai. Preflight P2 xác nhận phiên AWS, project và Budget, đồng thời không tìm thấy stack ứng dụng hoặc staging ở Sydney. Nghiệm thu runtime chờ triển khai. [Kết quả preflight](docs/PHASE-2-DEPLOYMENT-GATE.md#2-aws-preflight-chỉ-đọc)

## C. Phase 0 — Infrastructure Preparation

- AWS CLI `2.43.1`, SAM CLI `1.174.1` và profile `fcaj-workshop` được xác nhận trong Region `ap-southeast-2`. STS xác minh đúng project. Các quyền được dùng cho kế hoạch đã được đối chiếu qua IAM Policy Simulator.
- Đăng ký MFA TOTP cho AWS Builder ID đã được xác nhận. Trạng thái MFA của phiên CLI cũ vẫn chưa được xác nhận.
- Budget **$10/tháng** có hai cảnh báo chi phí thực tế **>$5** và **>$10**. Địa chỉ nhận đã xác minh. **Spend Limit $20/tháng** theo Console của chủ dự án.
- Workload estimate Sydney trên AWS Pricing Calculator đã xác minh ở khoảng **$6,21/tháng**. Kết quả thuộc kịch bản tải dự kiến, chưa có bằng chứng Billing của application stack. [Chi tiết dự toán](docs/COST.md) · [Bằng chứng Calculator](docs/phase-0-calculator.json)

## D. Phase 1 — Design Validation

**PASS** (chủ dự án thiujt duyệt ngày 04/12/2026). Đã kiểm chứng Open-Meteo cho cả năm thành phố và chạy thử backfill 90 ngày trong bộ nhớ. Rà soát cuối bổ sung kiểm tra giờ hợp lệ, chặn ghi backfill thiếu ngày và sửa preview dashboard. `npm.cmd test` đạt **38/38**, SAM lint và build offline đạt. Kiến trúc tham chiếu và dự toán Sydney đã đối chiếu. [Hợp đồng dữ liệu](docs/DATA-CONTRACT.md) · [Kiến trúc](docs/ARCHITECTURE.md) · [Ma trận nghiệm thu](docs/PHASE-1.md#h-rà-soát-cuối-phase-1)

Hai tệp sơ đồ đã mở và sửa thử thành công trong diagrams.net, có ảnh PNG để xem nhanh. PR #2 đã được review (38/38 test, dữ liệu Open-Meteo thật 90 ngày đủ 24/24 giờ cho cả năm thành phố) và merge. Chủ dự án duyệt Phase 1 với bản sơ đồ kỹ thuật này; bản nộp FCAJ do nhóm tự chỉnh lại ở giai đoạn báo cáo. [Draw.io](docs/architecture.drawio) · [XML](docs/architecture.xml) · [PNG](docs/architecture.png) · [Kiểm tra xác nhận](docs/PHASE-1.md#j-kiểm-tra-xác-nhận-của-nhóm)

## E. Technical Status

| Component | Implemented | Tested | Deployed | Notes |
|---|---|---|---|---|
| Open-Meteo client | Có | Mock HTTP/timeout và curl thật cho 5 thành phố | Chưa | Curl gọi trực tiếp API nhà cung cấp. Lambda trên AWS chưa gọi API. [Client](src/ingest/client.mjs) |
| Lambda ingestion | Có | Hourly và backfill trong bộ nhớ, contract, lỗi một phần | Chưa | Chưa xác minh invocation và retries trong AWS. [Handler](src/ingest/app.mjs) |
| S3 data model | Có | JSON Lines, khóa phân vùng và dashboard kiểm thử với storage giả lập | Chưa | Cần xác minh object và bucket policies khi triển khai. [Contract](docs/DATA-CONTRACT.md) |
| EventBridge Scheduler | Có trong SAM | SAM lint offline | Chưa | Chưa quan sát lịch kích hoạt Lambda thực tế. [SAM template](template.yaml) |
| Athena / Glue | Có | SAM lint offline. Chạy SQL trên AWS chưa xác minh. | Chưa | Có bảng projection, workgroup và 7 truy vấn SQL. [Truy vấn](athena/queries/) |
| CloudWatch / SNS | Có | Test EMF và SAM lint offline | Chưa | Chưa có log CloudWatch của ứng dụng hoặc email cảnh báo SNS. [Metrics](src/ingest/metrics.mjs) |
| Web dashboard | Có (giao diện mới 08/12) | Fixture dashboard v1 qua test contract. Giao diện "Bầu trời" 08/12: kiểm tra Chrome 320–1440 px (VI/EN), đúng CSP của CloudFront, chọn tỉnh từ bảng và từ mọi chấm trên bản đồ, so sánh, sắp xếp, hiệu ứng cuộn và chế độ giảm chuyển động đều đạt. | Chưa | URL công khai và dữ liệu làm mới qua CDN chưa xác minh. Font tự host trong `web/assets/fonts/` (OFL): Be Vietnam Pro, Bricolage Grotesque. [Web](web/) |
| Báo cáo Workshop (mục 5) | Bản nháp VI/EN | Build OK với Hugo 0.134.3 và template FCAJ; 16/16 liên kết nội bộ đúng | Không áp dụng | Thiếu 26/27 ảnh chụp từ AWS thật và sơ đồ nhóm tự vẽ. [Workshop](../workshop/) |
| CloudFront | Có trong SAM | SAM lint offline | Chưa | OAC, cache, HTTPS và response headers chờ kiểm thử AWS. [SAM template](template.yaml) |
| SAM infrastructure | Có | Lint và build offline PASS ở đợt rà soát cuối Phase 1 | Chưa | Stack ứng dụng chờ triển khai. [Hạ tầng](template.yaml) |

## F. What's Next — Việc cần làm tiếp theo

`P0` đến `P3` trong bảng này là mức ưu tiên bàn giao. Tên phase và các cổng nghiệm thu vẫn theo Master Plan. Chi tiết theo dõi ở [TASK-BOARD](docs/TASK-BOARD.md).

Phase 1 đã duyệt và deploy đã được phép (04/12). **Làm xong phần kỹ thuật trước** (P0–P1), sau đó mới chỉnh sơ đồ nộp và làm báo cáo (P2–P3). Người giữ lượt thực hiện P2 trên máy của mình theo [Checklist P2](docs/PHASE-2-CHECKLIST.md).

| Ưu tiên | Việc | Người phụ trách | Trạng thái | Nghiệm thu và bằng chứng | File liên quan | Phụ thuộc |
|---|---|---|---|---|---|---|
| — | Đăng nhập AWS và kiểm tra sẵn sàng deploy | thiujt | **DONE** | 04/12 13:49 trên máy thiujt: STS trả về project **Try Catch Finally**, Budget `fcaj-workshop-monthly` $10 còn, **chưa có CloudFormation stack nào** ở Sydney, `sam validate --lint` và `sam build` đạt. | [Workshop 5.2](../workshop/content/5-Workshop/5.2-Prerequisite/) | — |
| — | Nghiệm thu Phase 1 và phê duyệt triển khai P2 | thiujt | **DONE** | 04/12: chủ dự án merge PR #2, duyệt Phase 1 với sơ đồ kỹ thuật đã kiểm chứng và cho phép deploy. Sơ đồ nộp chỉnh ở giai đoạn báo cáo. | [PHASE-1](docs/PHASE-1.md) | — |
| P0 | Deploy và nghiệm thu Ingest (Phase 2) | Người nhận lượt (ai cũng được) | **Chờ review triển khai** | Change set được duyệt, stack ổn định, Scheduler ghi dữ liệu cả năm thành phố theo giờ vào S3. | [Checklist P2](docs/PHASE-2-CHECKLIST.md) · [SAM](template.yaml) | Nhận lượt và phê duyệt riêng cho commit Phase 2 và thao tác AWS |
| P0 | Kiểm tra trên AWS thật (Phase 4–5) | Người giữ lượt | TODO | Athena 7 query, logs, EMF metrics, dashboard vận hành, thử alarm và nhận email. | [Workshop 5.5 – 5.6](../workshop/content/5-Workshop/) | Deploy xong |
| P1 | Chạy liên tục ≈ 1 tuần, theo dõi alarm và chi phí | Người giữ lượt | BLOCKED | Dashboard cập nhật mỗi giờ; Billing khớp dự toán ~$6,21/tháng. Sửa lỗi phát sinh nếu có. | [COST](docs/COST.md) | Kiểm tra xong |
| P2 | Nhóm tự chỉnh bản nộp draw.io | Cả nhóm | TODO (giai đoạn báo cáo) | Nhóm tự chỉnh `docs/architecture.drawio`, xuất lại XML và PNG đồng bộ, chép PNG sang Workshop 5.1. | [Kiến trúc](docs/ARCHITECTURE.md) | Phần kỹ thuật xong |
| P2 | Hoàn thiện báo cáo Workshop và các báo cáo FCAJ khác | Cả nhóm | TODO (giai đoạn báo cáo) | Đủ 27 ảnh, sửa nội dung theo thực tế, viết lại bằng lời của nhóm; mỗi người chép mục 5 vào site Hugo cá nhân và tự viết các mục còn lại. | [Workshop](../workshop/) | Phần kỹ thuật xong |
| P3 | Video demo, cleanup và kiểm tra Billing sau 24–48 giờ | Người giữ lượt | BLOCKED | Video/live demo; `cleanup.mjs` xoá sạch stack; ảnh chứng minh. | [Workshop 5.8](../workshop/content/5-Workshop/5.8-Cleanup/) | Báo cáo đã có đủ ảnh |

## G. Team Handoff

### G.0 Lượt làm việc hiện tại (04/12/26)

**Lượt deploy còn trống, thành viên nào cũng được nhận.** Chủ dự án đã duyệt Phase 1 và mở lượt ngày 04/12. Đợt Phase 2 hiện tại dừng ở review mã và SAM offline. Việc tạo change set và deploy cần phê duyệt riêng. [Hồ sơ Phase 2](docs/PHASE-2.md)

**Nhận lượt trước khi làm** (tránh hai người cùng deploy một stack):

1. `git pull` trên `main` và xem dòng "Lượt hiện tại" ở mục A. Nếu đã có tên người khác thì không deploy.
2. Kiểm tra stack: `aws cloudformation describe-stacks --stack-name aqi-pipeline --profile fcaj-workshop --region ap-southeast-2` phải báo stack chưa tồn tại hoặc ở trạng thái `*_COMPLETE`, không phải `*_IN_PROGRESS`.
3. Sửa dòng "Lượt hiện tại" thành tên mình kèm giờ nhận, commit và push thẳng lên `main` (chỉ sửa dòng này). Push bị từ chối vì người khác vừa push thì `git pull` và xem lại bước 1.
4. Báo nhóm một câu là mình đang giữ lượt.

Sau đó thực hiện `DEPLOY-01` và `INGEST-01` theo [checklist P2](docs/PHASE-2-CHECKLIST.md). Các bước backfill, Athena, thử alarm và đưa web lên CloudFront đi theo các phase tiếp theo. [Workshop 5.3 – 5.6](../workshop/content/5-Workshop/)

Lưu bằng chứng change set, trạng thái stack, log và phân vùng S3 khi thực hiện. Che thông tin tài khoản trước khi chia sẻ. Khi trả lượt, cập nhật TASK-BOARD, trạng thái stack và đặt dòng "Lượt hiện tại" về "Còn trống" (hoặc tên người nhận tiếp), qua PR. [Danh sách ảnh Workshop](../workshop/README.md)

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

- Bản draw.io/XML kỹ thuật đã kiểm chứng. Nhóm cần tự chỉnh bản nộp theo §2.2 của Master Plan ở giai đoạn báo cáo. [Kiến trúc](docs/ARCHITECTURE.md)
- Phiên kiểm thử tại máy chưa chứng minh Scheduler, S3, Athena, CloudWatch/SNS hoặc CloudFront hoạt động trên AWS. Các hạng mục đó chờ deploy được duyệt và bằng chứng chạy thực tế.
- Open-Meteo trả HTTP 200 cho `past_days=93` trong một mẫu, trong khi tài liệu công bố 0–92. Giới hạn ứng dụng vẫn là 92 ngày mỗi lần backfill. [Chi tiết mẫu](docs/PHASE-1.md#d-testing)
- Backfill giờ từ chối ghi cả thành phố nếu thiếu dù chỉ một giờ trong khoảng ngày. Dữ liệu thật 90 ngày (04/09–02/12) đủ 24/24 giờ cho cả năm thành phố. Nếu sau này gặp lỗi `expected 24 hours`, chạy lại backfill với khoảng ngày tránh ngày thiếu.
- `tests/live-open-meteo.mjs` gọi Internet nên thỉnh thoảng lỗi do mạng (2/3 lần chạy ngày 04/12 lỗi ở bước curl, lần thứ ba đạt toàn bộ). Chạy lại trước khi kết luận là lỗi code.
- Các script mặc định `--profile fcaj-workshop`. Ai đặt tên profile khác phải truyền `--profile <tên>`.
- Template FCAJ chỉ build được với **Hugo 0.134.3** (bản mới bỏ hàm `getJSON` mà template dùng).
- Trên Windows, nếu AWS CLI báo không tìm thấy `fcaj-workshop`, trước hết kiểm tra terminal chạy với cùng người dùng Windows và biến `AWS_CONFIG_FILE` (mặc định `~/.aws/config`). [Hướng dẫn đăng nhập AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sign-in.html) · [Xử lý lỗi đăng nhập](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sign-in-troubleshoot.html)

  ```powershell
  aws configure list-profiles
  aws login --profile fcaj-workshop --region ap-southeast-2
  aws sts get-caller-identity --profile fcaj-workshop --region ap-southeast-2
  ```

  Đã gặp thực tế ngày 04/12 trên máy thiujt (AWS CLI 2.43.1): `aws login` báo thành công và lưu token trong `~/.aws/login/cache/`, nhưng **không ghi profile** vào `~/.aws/config`, nên `list-profiles` rỗng. Cách sửa: in session ARN của lần đăng nhập vừa rồi (lệnh chỉ in ARN, không in key), rồi tạo `~/.aws/config`:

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
| 04/12/2026 | Phase 2 (chuẩn bị) | Đăng nhập AWS trên máy deploy, kiểm tra chưa có stack, SAM validate/build đạt | thiujt | [`23cb806`](https://github.com/thiujt/AWS-Project/commit/23cb806) |
| 04/12/2026 | Kế hoạch | Làm việc luân phiên, ai giữ lượt thì deploy; làm xong kỹ thuật trước, draw.io và báo cáo sau; giao lượt deploy cho HoangBuuGCS220552 | thiujt | [`d0edcdd`](https://github.com/thiujt/AWS-Project/commit/d0edcdd) |
| 04/12/2026 | Phase 1 | Rà soát cuối, sửa kiểm tra giờ và backfill, sơ đồ kỹ thuật, checklist P2 (PR #2) | Codex / HoangBuuGCS220552 | [`ada8ed8`](https://github.com/thiujt/AWS-Project/commit/ada8ed8), [`9402784`](https://github.com/thiujt/AWS-Project/commit/9402784), [`dcd7fde`](https://github.com/thiujt/AWS-Project/commit/dcd7fde) |
| 04/12/2026 | Phase 1 → 2 | Merge PR #2; chủ dự án duyệt Phase 1 và cho phép deploy; khôi phục cách sửa lỗi profile của `aws login`; lượt deploy mở cho bất kỳ thành viên nào, nhận lượt trước khi làm | thiujt | Commit này |

## J. Milestone giao diện FCAJ

**IN REVIEW** trên `ui/dashboard-redesign`. Đã cập nhật tổng quan, vị trí năm thành phố, biểu đồ giờ có khoảng đứt khi thiếu dữ liệu, trạng thái dữ liệu và điều khiển bàn phím. **43/43** Node tests đạt và đã kiểm thử bốn viewport bằng Chrome local. Milestone này dựa trên Data Contract v1 của `main` và review riêng với PR #3. [Báo cáo và ảnh trước/sau](docs/UI-REVIEW.md)
