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

![Kết quả sts get-caller-identity](/images/5-Workshop/5.2-Prerequisite/sts-identity.png)

{{% notice warning %}}
Không chụp màn hình hay commit access key, secret key, file `.pem`, `.env` hoặc `samconfig.toml`. Che số tài khoản AWS (Account ID) trong ảnh khi đưa vào báo cáo.
{{% /notice %}}

#### Đặt ngân sách trước khi triển khai

Tạo **AWS Budget** để nhận email khi chi phí vượt mức dự kiến. Nhóm dùng Budget `fcaj-workshop-monthly` giới hạn **$10/tháng** với hai cảnh báo chi phí thực tế ở **$5** và **$10**.

![AWS Budget](/images/5-Workshop/5.2-Prerequisite/budget.png)

#### Lấy mã nguồn và chạy thử trên máy

```bash
git clone https://github.com/thiujt/AWS-Project.git
cd AWS-Project/air-quality-pipeline
npm test
```

Bộ test chạy hoàn toàn offline (không cần AWS, không gọi Internet) và phải báo tất cả test **pass**.

![Kết quả npm test](/images/5-Workshop/5.2-Prerequisite/npm-test.png)

Xem trước dashboard với dữ liệu thật mà chưa cần AWS:

```bash
node scripts/dev-server.mjs --live
```

Mở `http://localhost:5173`. Server này lấy dữ liệu trực tiếp từ Open-Meteo và dựng `dashboard.json` giống hệt Lambda.

![Dashboard chạy trên máy](/images/5-Workshop/5.2-Prerequisite/local-dashboard.png)
