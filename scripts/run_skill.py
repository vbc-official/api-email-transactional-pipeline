#!/usr/bin/env python3
"""Python runner and input validator for api-email-transactional-pipeline."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
