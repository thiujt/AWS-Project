---
title : "Chuẩn bị"
date : 2026-12-04
weight : 2
chapter : false
pre : " <b> 5.2. </b> "
---

#### Công cụ cần cài

| Công cụ | Phiên bản | Kiểm tra |
|---|---|---|
| Git | bất kỳ | `git --version` |
| Node.js | 22 trở lên | `node --version` |
| AWS CLI | v2 | `aws --version` |
| AWS SAM CLI | 1.x | `sam --version` |

Các lệnh trong workshop chạy được trên **Git Bash** (Windows) hoặc terminal macOS/Linux.

#### Tài khoản AWS

1. Đăng nhập AWS bằng tài khoản có **MFA**, không dùng tài khoản root.
2. Cấu hình một profile CLI dùng thông tin xác thực ngắn hạn. Workshop dùng profile `fcaj-workshop` và Region **Asia Pacific (Sydney) `ap-southeast-2`**.
3. Kiểm tra đúng tài khoản và Region:

```bash
aws sts get-caller-identity --profile fcaj-workshop --region ap-southeast-2
```

<!-- ![Kết quả sts get-caller-identity](/images/5-Workshop/5.2-Prerequisite/sts-identity.png) -->

{{% notice warning %}}
Không chụp màn hình hay commit access key, secret key, file `.pem`, `.env` hoặc `samconfig.toml`. Che số tài khoản AWS (Account ID) trong ảnh khi đưa vào báo cáo.
{{% /notice %}}

#### Đặt ngân sách trước khi triển khai

Tạo **AWS Budget** để nhận email khi chi phí vượt mức dự kiến. Nhóm dùng Budget `fcaj-workshop-monthly` ở mức **$10/tháng** với hai cảnh báo chi phí thực tế ở **$5** và **$10**. Email đã được xác nhận trong lần nghiệm thu Phase 0. [Báo cáo Phase 0](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-0.md)

<!-- ![AWS Budget](/images/5-Workshop/5.2-Prerequisite/budget.png) -->

#### Lấy mã nguồn và chạy thử trên máy

```bash
git clone https://github.com/thiujt/AWS-Project.git
cd AWS-Project/air-quality-pipeline
npm test
```

Bộ test chạy tại máy. Nhóm ghi nhận **51/51 test đạt** trên bản dùng để triển khai, bao gồm danh mục 34 điểm, xử lý lỗi theo từng điểm và hợp đồng `dashboard.json`. [Hồ sơ kiểm thử](https://github.com/thiujt/AWS-Project/blob/3ebe193912300cde8d42f543f8903fdb9b1d710a/air-quality-pipeline/docs/PHASE-2-CHECKLIST.md#5-bằng-chứng-triển-khai-14122026)

<!-- ![Kết quả npm test](/images/5-Workshop/5.2-Prerequisite/npm-test.png) -->

Xem trước dashboard với dữ liệu thật mà chưa cần AWS:

```bash
node scripts/dev-server.mjs --live
```

Mở `http://localhost:5173`. Server này lấy dữ liệu trực tiếp từ Open-Meteo và dựng `dashboard.json` giống hệt Lambda.

![Dashboard bản thử nghiệm năm điểm chạy trên máy](/images/5-Workshop/5.2-Prerequisite/local-dashboard.png)

Ảnh trên là bản thử nghiệm năm điểm ngày 04/12/2026. [Mục 5.4](../5.4-Publish-and-load-data/) có ảnh bản triển khai 34 điểm.
