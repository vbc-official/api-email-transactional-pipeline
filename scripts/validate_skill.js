#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
  "id": "047",
  "slug": "api-email-transactional-pipeline",
  "title": "Transactional Email Pipelines, Templates, and Bounce Handling",
  "description": "Builds reliable transactional email pipelines with queued dispatch, versioned React/HTML templates, SPF/DKIM/DMARC alignment, suppression lists, and bounce/complaint webhooks.",
  "category": "Backend & API Architecture",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Email Provider",
      "detail": "Postmark, Amazon SES, Resend, or SendGrid with webhook support."
    },
    {
      "field": "Sending Domain",
      "detail": "Dedicated transactional subdomain (for example, mail.example.com) with SPF, DKIM, and DMARC."
    },
    {
      "field": "Template System",
      "detail": "React Email, MJML, or Handlebars with both HTML and plain-text fallbacks."
    },
    {
      "field": "Suppression Policy",
      "detail": "Hard-bounce immediate block, soft-bounce threshold, and spam-complaint unsubscribe rules."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Configure Domain Authentication (SPF, DKIM, DMARC)",
      "actions": [
        "Publish DKIM CNAME/TXT records and SPF include records for the transactional subdomain.",
        "Configure DMARC (starting with p=none/quarantine -> p=reject) with aggregate reporting."
      ]
    },
    {
      "stepTitle": "Build Typed, Accessible Email Templates",
      "actions": [
        "Author responsive templates (React Email / MJML) with validated template props and automatic plain-text generation.",
        "Escape all user-supplied variables and avoid placing raw secrets or long-lived tokens in unencrypted email logs."
      ]
    },
    {
      "stepTitle": "Implement Queued, Idempotent Email Dispatcher",
      "actions": [
        "Enqueue email jobs with a deterministic idempotency_key (for example, receipt:{invoice_id}) so retries never send duplicate emails.",
        "Check the email_suppressions table before calling the provider API; skip suppressed addresses and log the reason."
      ]
    },
    {
      "stepTitle": "Ingest Bounce, Complaint, and Delivery Webhooks",
      "actions": [
        "Verify provider webhook signatures (SNS/SES, Postmark, Resend/Svix) and record delivery status transitions.",
        "Immediately add recipients to email_suppressions on HardBounce or SpamComplaint events."
      ]
    },
    {
      "stepTitle": "Test Templates and Failure Paths",
      "actions": [
        "Use local SMTP catchers (Mailpit/Inbucket) in dev/CI and test bounce webhook handling.",
        "Monitor bounce rate (< 2%) and complaint rate (< 0.1%) with alerts."
      ]
    }
  ],
  "rules": [
    "Every transactional email must have both HTML and text/plain parts.",
    "Hard bounce rate must stay below 2% and spam complaint rate below 0.1% to avoid provider suspension.",
    "Never put password-reset or magic-link tokens in URLs logged to analytics or third-party trackers."
  ],
  "pitfalls": [
    "Calling SMTP/Resend/SES synchronously inside POST /auth/register, causing 5-second signups or 500s on provider hiccups.",
    "Repeatedly sending emails to hard-bounced addresses, getting the domain blacklisted by Gmail/Microsoft.",
    "Forgetting to escape user-provided names/subjects, allowing HTML injection inside email bodies."
  ],
  "checklist": [
    "Versioned HTML + plain-text email templates with typed props.",
    "Queued email worker with idempotency and pre-send suppression check.",
    "Verified bounce/complaint webhook handler updating email_suppressions.",
    "SPF/DKIM/DMARC DNS checklist and Mailpit local test verification."
  ]
};

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
