# Transactional Email Pipelines, Templates, and Bounce Handling (Hệ thống Gửi Email Giao dịch, Template và Xử lý Bounce)

> **Category / Danh mục:** Backend & API Architecture | **Repository:** `vbc-official/api-email-transactional-pipeline` | **License:** MIT

- **EN:** Builds reliable transactional email pipelines with queued dispatch, versioned React/HTML templates, SPF/DKIM/DMARC alignment, suppression lists, and bounce/complaint webhooks.
- **VI:** **Hệ thống Gửi Email Giao dịch, Template và Xử lý Bounce** - Xây dựng luồng email giao dịch ổn định với hàng đợi gửi, template React/HTML quản lý phiên bản, căn chỉnh SPF/DKIM/DMARC, danh sách chặn và webhook bounce/khiếu nại.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **Transactional Email Pipelines, Templates, and Bounce Handling** (**Hệ thống Gửi Email Giao dịch, Template và Xử lý Bounce**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- Sending critical user emails (verification links, password resets, magic links, receipts, security alerts) reliably.
- Preventing email provider outages or rate limits from slowing down API signup or checkout endpoints.
- Protecting domain sender reputation by automatically suppressing hard bounces and spam complaints.

**Sample Prompts (EN / VI):**
- *"Use `api-email-transactional-pipeline` to execute Transactional Email Pipelines, Templates, and Bounce Handling for my current project."*
- *"Áp dụng skill `api-email-transactional-pipeline` (Hệ thống Gửi Email Giao dịch, Template và Xử lý Bounce) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for Transactional Email Pipelines, Templates, and Bounce Handling."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Never send email synchronously in an HTTP request: enqueue an email job (or outbox event) with an idempotency key.
- Protect sender reputation ruthlessly: check a local suppression list before sending, and honor hard bounces and complaints immediately.
- Separate transactional and marketing streams: use dedicated subdomains/IPs so marketing blasts never hurt password-reset deliverability.

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **Email Provider** | Postmark, Amazon SES, Resend, or SendGrid with webhook support. |
| **Sending Domain** | Dedicated transactional subdomain (for example, mail.example.com) with SPF, DKIM, and DMARC. |
| **Template System** | React Email, MJML, or Handlebars with both HTML and plain-text fallbacks. |
| **Suppression Policy** | Hard-bounce immediate block, soft-bounce threshold, and spam-complaint unsubscribe rules. |

**Sample JSON Payload (`input.json`):**
```json
{
  "Email Provider": "<Postmark, Amazon SES, Resend, or SendGrid with w>",
  "Sending Domain": "<Dedicated transactional subdomain (for example, >",
  "Template System": "<React Email, MJML, or Handlebars with both HTML >",
  "Suppression Policy": "<Hard-bounce immediate block, soft-bounce thresho>"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Configure Domain Authentication (SPF, DKIM, DMARC)
  - Publish DKIM CNAME/TXT records and SPF include records for the transactional subdomain.
  - Configure DMARC (starting with p=none/quarantine -> p=reject) with aggregate reporting.

### Step 2: Build Typed, Accessible Email Templates
  - Author responsive templates (React Email / MJML) with validated template props and automatic plain-text generation.
  - Escape all user-supplied variables and avoid placing raw secrets or long-lived tokens in unencrypted email logs.

### Step 3: Implement Queued, Idempotent Email Dispatcher
  - Enqueue email jobs with a deterministic idempotency_key (for example, receipt:{invoice_id}) so retries never send duplicate emails.
  - Check the email_suppressions table before calling the provider API; skip suppressed addresses and log the reason.

### Step 4: Ingest Bounce, Complaint, and Delivery Webhooks
  - Verify provider webhook signatures (SNS/SES, Postmark, Resend/Svix) and record delivery status transitions.
  - Immediately add recipients to email_suppressions on HardBounce or SpamComplaint events.

### Step 5: Test Templates and Failure Paths
  - Use local SMTP catchers (Mailpit/Inbucket) in dev/CI and test bounce webhook handling.
  - Monitor bounce rate (< 2%) and complaint rate (< 0.1%) with alerts.

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- Every transactional email must have both HTML and text/plain parts.
- Hard bounce rate must stay below 2% and spam complaint rate below 0.1% to avoid provider suspension.
- Never put password-reset or magic-link tokens in URLs logged to analytics or third-party trackers.

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Calling SMTP/Resend/SES synchronously inside POST /auth/register, causing 5-second signups or 500s on provider hiccups.
- [!] Repeatedly sending emails to hard-bounced addresses, getting the domain blacklisted by Gmail/Microsoft.
- [!] Forgetting to escape user-provided names/subjects, allowing HTML injection inside email bodies.

### Verification Checklist
- [ ] Versioned HTML + plain-text email templates with typed props.
- [ ] Queued email worker with idempotency and pre-send suppression check.
- [ ] Verified bounce/complaint webhook handler updating email_suppressions.
- [ ] SPF/DKIM/DMARC DNS checklist and Mailpit local test verification.

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/api-email-transactional-pipeline.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\api-email-transactional-pipeline` (Windows) or `~/.gemini/config/plugins/api-email-transactional-pipeline` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/api-email-transactional-pipeline/` into `.agents/skills/api-email-transactional-pipeline` or `.claude/skills/api-email-transactional-pipeline`.

### Repository Layout / Cấu trúc tệp
```text
api-email-transactional-pipeline/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/api-email-transactional-pipeline/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
