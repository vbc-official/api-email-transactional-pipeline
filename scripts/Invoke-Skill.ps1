<#
.SYNOPSIS
PowerShell runner for standalone skill repository api-email-transactional-pipeline.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/api-email-transactional-pipeline'
)

$ErrorActionPreference = 'Stop'
$SkillId = '047'
$SkillSlug = 'api-email-transactional-pipeline'
$RepoUrl = 'https://github.com/vbc-official/api-email-transactional-pipeline.git'

$RequiredInputs = @(
    @{ Field = 'Email Provider'; Detail = 'Postmark, Amazon SES, Resend, or SendGrid with webhook support.' },
    @{ Field = 'Sending Domain'; Detail = 'Dedicated transactional subdomain (for example, mail.example.com) with SPF, DKIM, and DMARC.' },
    @{ Field = 'Template System'; Detail = 'React Email, MJML, or Handlebars with both HTML and plain-text fallbacks.' },
    @{ Field = 'Suppression Policy'; Detail = 'Hard-bounce immediate block, soft-bounce threshold, and spam-complaint unsubscribe rules.' }
)
$Checklist = @(
    'Versioned HTML + plain-text email templates with typed props.',
    'Queued email worker with idempotency and pre-send suppression check.',
    'Verified bounce/complaint webhook handler updating email_suppressions.',
    'SPF/DKIM/DMARC DNS checklist and Mailpit local test verification.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Transactional Email Pipelines, Templates, and Bounce Handling'
            Category = 'Backend & API Architecture'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
