# Tiến độ dự án và bàn giao nhóm

**Bàn giao ngày 23/12/2026.** [Báo cáo chung: Proposal và Workshop](https://thiujt.github.io/FCAJ-Report/) · [Video demo 05:12](https://github.com/thiujt/AWS-Project/blob/ddb9591e143b94d0f075a0b7a0f035bc6e8b55cb/workshop/demo.mp4). Mã nguồn đã hỗ trợ 34 điểm đại diện và có bản mẫu CAMS kiểm thử tại máy. Baseline Phase 0/1 và các mốc AWS bên dưới ghi lại phạm vi đã nghiệm thu. [Phạm vi và kiểm thử mở rộng](docs/VIETNAM-COVERAGE.md)

## A. Project Overview

**Vietnam Air Quality Data Pipeline & Public Dashboard** thu thập dữ liệu CAMS theo giờ cho 34 điểm đại diện ở Việt Nam, lưu dữ liệu thô trên S3, phân tích qua Athena và phục vụ dashboard công khai qua CloudFront. Dự án phục vụ Workshop FCAJ.

| Mục | Thông tin |
|---|---|
| Repository | [thiujt/AWS-Project](https://github.com/thiujt/AWS-Project) |
| Kế hoạch | [Master Plan v2.2](../AWS_Air_Quality_Pipeline_Master_Plan_v2.2.md) |
| Môi trường | AWS project **Try Catch Finally**, Sydney `ap-southeast-2`, profile `fcaj-workshop`. Kiểm thử mã nguồn tại máy dùng Node.js 22. |
| Cập nhật | 23/12/2026, giờ Việt Nam |
| Nhánh chuẩn bị triển khai | `main` đã có mã ingest (PR #3) và danh mục 34 điểm (PR #5). Người giữ lượt chốt SHA trước Gate A. [Checklist P2](docs/PHASE-2-CHECKLIST.md) |
| Mốc rà soát 34 điểm | `99f5fea` trên `main` đạt 49/49 test tại máy. [Phạm vi](docs/VIETNAM-COVERAGE.md) |
| Cách làm việc | **Luân phiên**: ai giữ lượt thì làm và deploy trên máy của mình; mỗi lúc chỉ **một người** thao tác với stack chung `aqi-pipeline`. **Làm xong phần kỹ thuật trước**, sau đó mới làm draw.io và các báo cáo theo yêu cầu FCAJ. |
| **Lượt hiện tại** | **hoangbuu113**, nhận lúc 08/12/2026 10:16 giờ Việt Nam qua chủ dự án thiujt. Stack `aqi-pipeline` đã triển khai và P2 đã đủ bằng chứng kỹ thuật. [Mục G.0](#g0-lượt-làm-việc-hiện-tại-041226) |

## B. Current Progress

| Phase theo Master Plan | Trạng thái | Milestone |
|---|---|---|
| Phase 0 — Chuẩn bị | **PASS** | Đã nghiệm thu môi trường, quyền theo phạm vi mô phỏng, bảo vệ chi phí và dự toán. [Báo cáo Phase 0](docs/PHASE-0.md) |
| Phase 1 — Thiết kế | **APPROVED** (chủ dự án duyệt 04/12) | API, hợp đồng v1, dự toán và bản draw.io/XML kỹ thuật đã kiểm chứng. Bản sơ đồ nộp FCAJ do nhóm tự chỉnh ở giai đoạn báo cáo. [Báo cáo Phase 1](docs/PHASE-1.md) |
| Phase 2 — Ingest | **READY FOR ACCEPTANCE** | Stack `aqi-pipeline` tại Sydney đạt `CREATE_COMPLETE` ngày 14/12/2026. Hai lượt Scheduler 21:05 và 22:05 giờ Việt Nam ghi đủ dữ liệu 34 điểm. T01 và T02 đạt. [Bằng chứng triển khai](docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026) |
| Phase 3–5 — Backfill, phân tích, giám sát | **READY FOR ACCEPTANCE** | Backfill 90 ngày đủ 3.060 phân vùng và Athena Q1–Q7 đã chạy. Người nhận xác nhận đã nhận cả email `ALARM` và `OK` từ phép thử CloudWatch → SNS ngày 15/12. [Bằng chứng triển khai](docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026) |
| Phase 6 — Web | **READY FOR ACCEPTANCE** | CloudFront trả dữ liệu thật của 34 điểm. Mobile 375 px, desktop 1440 px, kiểm tra truy cập và Lighthouse đã có bằng chứng. [Nghiệm thu kỹ thuật](docs/PHASE-6-7-CHECKLIST.md#phase-6--dashboard-cloudfront) |
| Phase 7 — Bảo mật và kiểm thử | **READY FOR ACCEPTANCE** | 218/218 khung giờ, T11 đạt khi thử lại, Cost Explorer đủ 7 ngày UTC và 9 tệp CloudFront khớp bản tích hợp. [Nghiệm thu](docs/PHASE-6-7-CHECKLIST.md#đối-chiếu-ngày-23122026) |
| Phase 8 — Workshop và nộp | **IN PROGRESS** | [Báo cáo chung](https://thiujt.github.io/FCAJ-Report/) · [Video](https://github.com/thiujt/AWS-Project/blob/ddb9591e143b94d0f075a0b7a0f035bc6e8b55cb/workshop/demo.mp4) · [Phân công](docs/PHASE-8-HANDOFF.md). Chờ ảnh AWS Console (CONSOLE-01), sơ đồ nhóm chỉnh tay, hồ sơ cá nhân và cleanup sau demo. |

Phase 1 dùng kiểm thử tại máy và API Open-Meteo công khai. Preflight P2 ngày 04/12 xác nhận phiên AWS, project và Budget, đồng thời không tìm thấy stack ứng dụng hoặc staging ở Sydney tại thời điểm kiểm tra. Kiểm tra lại trước khi trình Gate A. [Kết quả preflight](docs/PHASE-2-DEPLOYMENT-GATE.md#2-aws-preflight-chỉ-đọc)

## C. Phase 0 — Infrastructure Preparation

- AWS CLI `2.43.1`, SAM CLI `1.174.1` và profile `fcaj-workshop` được xác nhận trong Region `ap-southeast-2`. STS xác minh đúng project. Các quyền được dùng cho kế hoạch đã được đối chiếu qua IAM Policy Simulator.
- Đăng ký MFA TOTP cho AWS Builder ID đã được xác nhận. Trạng thái MFA của phiên CLI cũ vẫn chưa được xác nhận.
- Budget **$10/tháng** có hai cảnh báo chi phí thực tế **>$5** và **>$10**. Địa chỉ nhận đã xác minh. **Spend Limit $20/tháng** theo Console của chủ dự án.
- Workload estimate Sydney trên AWS Pricing Calculator đã xác minh ở khoảng **$6,21/tháng**. Kịch bản này dùng năm điểm. Xem cuối COST.md để đối chiếu dự toán cho 34 điểm và chi phí toàn tài khoản. [Chi tiết dự toán](docs/COST.md) · [Bằng chứng Calculator](docs/phase-0-calculator.json)

## D. Phase 1 — Design Validation

**PASS** (chủ dự án thiujt duyệt ngày 04/12/2026). Đã kiểm chứng Open-Meteo cho cả năm thành phố và chạy thử backfill 90 ngày trong bộ nhớ. Rà soát cuối bổ sung kiểm tra giờ hợp lệ, chặn ghi backfill thiếu ngày và sửa preview dashboard. `npm.cmd test` đạt **38/38**, SAM lint và build offline đạt. Kiến trúc tham chiếu và dự toán Sydney đã đối chiếu. [Hợp đồng dữ liệu](docs/DATA-CONTRACT.md) · [Kiến trúc](docs/ARCHITECTURE.md) · [Ma trận nghiệm thu](docs/PHASE-1.md#h-rà-soát-cuối-phase-1)

Hai tệp sơ đồ đã mở và sửa thử thành công trong diagrams.net, có ảnh PNG để xem nhanh. PR #2 đã được review (38/38 test, dữ liệu Open-Meteo thật 90 ngày đủ 24/24 giờ cho cả năm thành phố) và merge. Chủ dự án duyệt Phase 1 với bản sơ đồ kỹ thuật này; bản nộp FCAJ do nhóm tự chỉnh lại ở giai đoạn báo cáo. [Draw.io](docs/architecture.drawio) · [XML](docs/architecture.xml) · [PNG](docs/architecture.png) · [Kiểm tra xác nhận](docs/PHASE-1.md#j-kiểm-tra-xác-nhận-của-nhóm)

## E. Technical Status

| Component | Implemented | Tested | Deployed | Notes |
|---|---|---|---|---|
| Open-Meteo client | Có | Mô phỏng HTTP/timeout và lấy dữ liệu thật cho 34 điểm | Có | Lambda hourly và backfill đã lấy dữ liệu Open-Meteo. [Phạm vi 34 điểm](docs/VIETNAM-COVERAGE.md) |
| Lambda ingestion | Có | Hai lượt hourly thủ công và backfill 90 ngày trên AWS | Có | T02 và T07 đạt. [Handler](src/ingest/app.mjs) |
| S3 data model | Có | Đối chiếu JSON Lines, khóa phân vùng và dashboard v1 trên S3 | Có | 68 phân vùng hourly và 3.060 phân vùng backfill. [Contract](docs/DATA-CONTRACT.md) |
| EventBridge Scheduler | Có | T01 đạt qua hai lượt 21:05 và 22:05 giờ Việt Nam | Có | Lịch chạy phút 05 mỗi giờ. Hai lượt ghi đủ 34 điểm và có `CitiesFailed=0`. [Checklist P2](docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026) |
| Athena / Glue | Có | Q1–Q7 và partition pruning đã kiểm thử trên AWS | Có | Q4–Q6 chia theo nhóm tỉnh để giữ cutoff 10 MiB. [Truy vấn](athena/queries/) |
| CloudWatch / SNS | Có | Tám metric alarm có ALARM/OK actions và một subscription email đã xác nhận | Có | Phép thử alarm AQI Hà Nội đi qua CloudWatch → SNS. Người nhận xác nhận đã nhận cả hai email. [Bằng chứng triển khai](docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026) |
| Web dashboard | Có | UI trong PR #6 đã kiểm tra ở Chrome 320–1440 px tại máy. | Có | Trang và dữ liệu v1 qua CloudFront đều trả 200, đủ 34 điểm. Hai S3 origin trả 403 khi truy cập ẩn danh. [Dashboard công khai](https://d24mmvmp0on6hb.cloudfront.net/) |
| Báo cáo Workshop (mục 5) | Bản chung VI/EN, 11 trang (5.1–5.11) | Build OK với Hugo 0.134.3 và template FCAJ, đăng trên GitHub Pages | Không áp dụng | Chờ 22 ảnh AWS Console, sơ đồ nhóm chỉnh tay và ảnh cleanup production. [Báo cáo chung](https://thiujt.github.io/FCAJ-Report/) |
| CloudFront | Có | HTTPS 200, CSP hiện diện và S3 trực tiếp trả 403 | Có | CloudFront đọc web bucket qua OAC. [SAM template](template.yaml) |
| SAM infrastructure | Có | Lint, build và CloudFormation transform đạt | Có | Stack tại Sydney đạt `CREATE_COMPLETE`. [Hạ tầng](template.yaml) |

## F. What's Next — Việc cần làm tiếp theo

`P0` đến `P3` trong bảng này là mức ưu tiên bàn giao. Tên phase và các cổng nghiệm thu vẫn theo Master Plan. Chi tiết theo dõi ở [TASK-BOARD](docs/TASK-BOARD.md).

Phase 1 đã duyệt ngày 04/12. Stack Sydney đã qua Gate A/B ngày 14/12. Ngày 23/12, nhóm đã có kết quả thử cảnh báo và chi phí. Còn hoàn thiện sơ đồ nộp và hồ sơ FCAJ. [Checklist P2](docs/PHASE-2-CHECKLIST.md)

| Ưu tiên | Việc | Người phụ trách | Trạng thái | Nghiệm thu và bằng chứng | File liên quan | Phụ thuộc |
|---|---|---|---|---|---|---|
| — | Đăng nhập AWS và kiểm tra sẵn sàng deploy | thiujt | **DONE** | 04/12 13:49 trên máy thiujt: STS trả về project **Try Catch Finally**, Budget `fcaj-workshop-monthly` $10 còn, **chưa có CloudFormation stack nào** ở Sydney, `sam validate --lint` và `sam build` đạt. | [Workshop 5.2](../workshop/content/5-Workshop/5.2-Prerequisite/) | — |
| — | Nghiệm thu Phase 1 và phê duyệt triển khai P2 | thiujt | **DONE** | 04/12: chủ dự án merge PR #2, duyệt Phase 1 với sơ đồ kỹ thuật đã kiểm chứng và cho phép deploy. Sơ đồ nộp chỉnh ở giai đoạn báo cáo. | [PHASE-1](docs/PHASE-1.md) | — |
| P0 | Nghiệm thu Ingest (Phase 2) | hoangbuu113 | **READY FOR ACCEPTANCE** | Stack ổn định. Hai lượt Scheduler liên tiếp ghi đủ 34 điểm vào S3 và dashboard. | [Checklist P2](docs/PHASE-2-CHECKLIST.md) · [SAM](template.yaml) | Đã qua Gate A/B và T01/T02 |
| P0 | Kiểm tra trên AWS thật (Phase 4–5) | Người giữ lượt | DONE | Athena Q1–Q7 đạt. CloudWatch ghi nhận hai action thành công và người nhận xác nhận cả email ALARM lẫn OK. | [Bằng chứng triển khai](docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026) | Deploy xong |
| P1 | Chạy liên tục và đo chi phí | Người giữ lượt | DONE | Đủ 168/168 giờ đầu và 7 ngày UTC | [Biên bản](docs/PHASE-6-7-CHECKLIST.md) | Phase 4–5 đạt |
| P2 | Nhóm tự chỉnh bản nộp draw.io | Cả nhóm | TODO (giai đoạn báo cáo) | Nhóm tự chỉnh `docs/architecture.drawio`, xuất lại XML và PNG đồng bộ, chép PNG sang Workshop 5.1. | [Kiến trúc](docs/ARCHITECTURE.md) | Phần kỹ thuật xong |
| P2 | Hoàn thiện báo cáo Workshop và các báo cáo FCAJ khác | Cả nhóm | IN PROGRESS | Bản chung Proposal và Workshop là báo cáo FCAJ-Report của thiujt (chốt 24/12). Mỗi người chép hai phần đó vào site Hugo cá nhân, tự viết Worklog, Events, Self-evaluation, Feedback. Còn chờ 22 ảnh AWS Console. | [Báo cáo chung](https://thiujt.github.io/FCAJ-Report/) | Phần kỹ thuật xong |
| P3 | Demo, cleanup và kiểm tra Billing sau 24–48 giờ | Người giữ lượt | IN PROGRESS | [Video 05:12](https://github.com/thiujt/AWS-Project/blob/ddb9591e143b94d0f075a0b7a0f035bc6e8b55cb/workshop/demo.mp4) đã có. Cleanup production chờ cả nhóm duyệt sau demo; kiểm tra Billing 24–48 giờ sau đó rơi vào sau hạn 31/12. | [Workshop 5.9](https://thiujt.github.io/FCAJ-Report/vi/5-workshop/5.9-cleanup/) | Lưu hồ sơ trước cleanup |

## G. Team Handoff

### G.0 Lượt làm việc hiện tại (04/12/26)

**Tên người giữ lượt nằm ở mục A.** Chủ dự án đã duyệt Phase 1 và mở lượt ngày 04/12. Việc tạo và thực thi change set cần phê duyệt riêng. [Checklist P2](docs/PHASE-2-CHECKLIST.md) · [Quy trình duyệt](docs/PHASE-2-DEPLOYMENT-GATE.md#5-hai-cổng-phê-duyệt)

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
