import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

export function buildDetailedAuditReport(payload: Record<string, unknown>): string {
  const summary = validateSkillInput(payload);
  const lines: string[] = [
    `# Audit Report: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `- Ready: ${summary.ready}`,
    `- Readiness: ${summary.readinessPercent}%`,
    `- Missing: ${summary.missingFields.join(", ") || "None"}`,
    "",
    "## Workflow Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((step, idx) => {
    lines.push(`${idx + 1}. **${step.stepTitle}**`);
    step.actions.forEach((a) => lines.push(`   - ${a}`));
  });
  lines.push("", "## Guardrails");
  SKILL_SPEC.rules.forEach((r) => lines.push(`- ${r}`));
  return lines.join("\n");
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
