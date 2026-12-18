---
name: api-email-transactional-pipeline
description: >-
  Use when: Sending critical user emails (verification links, password resets, magic links, receipts, security alerts) reliably. Builds reliable transactional email pipelines with queued dispatch, versioned React/HTML templates, SPF/DKIM/DMARC alignment, suppression lists, and bounce/complaint webhooks. Produces: Versioned HTML + plain-text email templates with typed props. | Kích hoạt khi cần: Hệ thống Gửi Email Giao dịch, Template và Xử lý Bounce - Xây dựng luồng email giao dịch ổn định với hàng đợi gửi, template React/HTML quản lý phiên bản, căn chỉnh SPF/DKIM/DMARC, danh sách chặn và webhook bounce/khiếu nại..
---

# Transactional Email Pipelines, Templates, and Bounce Handling (Hệ thống Gửi Email Giao dịch, Template và Xử lý Bounce)

> **Language Rule / Quy tắc ngôn ngữ:** Respond in the user's language (English or Vietnamese) or bilingually when requested.
> **Category / Danh mục:** Backend & API Architecture | **Repository:** `vbc-official/api-email-transactional-pipeline`
> **VI Summary:** Xây dựng luồng email giao dịch ổn định với hàng đợi gửi, template React/HTML quản lý phiên bản, căn chỉnh SPF/DKIM/DMARC, danh sách chặn và webhook bounce/khiếu nại.

## 1. When to Use / Khi nào kích hoạt
- Sending critical user emails (verification links, password resets, magic links, receipts, security alerts) reliably.
- Preventing email provider outages or rate limits from slowing down API signup or checkout endpoints.
- Protecting domain sender reputation by automatically suppressing hard bounces and spam complaints.

## 2. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn
- Never send email synchronously in an HTTP request: enqueue an email job (or outbox event) with an idempotency key.
- Protect sender reputation ruthlessly: check a local suppression list before sending, and honor hard bounces and complaints immediately.
- Separate transactional and marketing streams: use dedicated subdomains/IPs so marketing blasts never hurt password-reset deliverability.

## 3. Required Inputs / Dữ liệu đầu vào
| Input Field | Requirement & Format |
| :--- | :--- |
| **Email Provider** | Postmark, Amazon SES, Resend, or SendGrid with webhook support. |
| **Sending Domain** | Dedicated transactional subdomain (for example, mail.example.com) with SPF, DKIM, and DMARC. |
| **Template System** | React Email, MJML, or Handlebars with both HTML and plain-text fallbacks. |
| **Suppression Policy** | Hard-bounce immediate block, soft-bounce threshold, and spam-complaint unsubscribe rules. |

## 4. Step-by-Step Workflow / Quy trình thực hiện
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

## 5. Rules, Formulas & Guardrails / Quy tắc kiểm soát
- Every transactional email must have both HTML and text/plain parts.
- Hard bounce rate must stay below 2% and spam complaint rate below 0.1% to avoid provider suspension.
- Never put password-reset or magic-link tokens in URLs logged to analytics or third-party trackers.

## 6. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu
### Common Pitfalls to Avoid
- [!] Calling SMTP/Resend/SES synchronously inside POST /auth/register, causing 5-second signups or 500s on provider hiccups.
- [!] Repeatedly sending emails to hard-bounced addresses, getting the domain blacklisted by Gmail/Microsoft.
- [!] Forgetting to escape user-provided names/subjects, allowing HTML injection inside email bodies.

### Verification Checklist
- [ ] Versioned HTML + plain-text email templates with typed props.
- [ ] Queued email worker with idempotency and pre-send suppression check.
- [ ] Verified bounce/complaint webhook handler updating email_suppressions.
- [ ] SPF/DKIM/DMARC DNS checklist and Mailpit local test verification.
