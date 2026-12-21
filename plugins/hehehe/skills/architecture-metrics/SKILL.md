---
name: architecture-metrics
description: Select a Lite, Standard, or Strict project profile and measure non-trivial frontend or backend coupling with a separate 0-10 evidence-based score, profile-aware thresholds, repository-relative dependency signals, and structural hard failures. Use during architecture planning, implementation review, preflight, or cleanup for TypeScript, JavaScript, Python, or Go projects.
---

# hehehe:architecture-metrics

For High Risk application review, run the installed architecture-metrics script `node <scripts>/project-profile.mjs --project <root> --json --review backend` (use `frontend` or `both` as applicable). Read the guidance and retain its SHA-256. On subsequent reads compare locally, rereading on a changed or missing digest. Omit duplicate bodies from output. Retain warnings and decisions. Cite each skill and its SHA-256 prefix, the reviewed revision or diff, and a concrete file/line showing how the boundary behaves. A digest identifies the guidance only. If the profile checkout differs from the review target, verify applicability or mark it unverified. Missing guidance or code evidence means unverified.

## Project Profile

Resolve `scripts/project-profile.mjs` relative to this `SKILL.md`. For a read-only review, omit `--write` and use the JSON returned for the reviewed revision. Do not modify the checkout. For implementation work, run:

```text
node <resolved-script-path> --project <project-root> --write --json
```

For write mode verify the new `.hehehe/architecture-profile.json` matches the CLI output. In either mode require a successful exit and parseable report before using its `selected_profile` and `coupling_thresholds`.

## Decide from the current report and diff

For read-only review, report in the reply only. During implementation use the active run's `checks.md`. Never infer eligibility from size or a cached report. Recheck after scope, policy or profile inputs change.

- When `local_review_candidate` is true (automatic Lite, score 0, no architecture policy or override), skip numeric coupling and its scoring reference for a change confined to one unit with clear ownership, local tests and no adverse dependency changes. This includes contained High Risk work. Record the reason, profile, revision, unit, boundary and dependency evidence, hard failures and decision in one short entry. Keep the full risk review, tests and all required gates.
- For multiple units, ownership or isolation concerns, wider fan-out, a new dependency across boundaries, required scoring, any override, missing flag or doubt, read [references/coupling.md](references/coupling.md) and score every changed unit. Report the highest score. Never drop a blocking finding or override a required check.
- Read [references/project-profiles.md](references/project-profiles.md) only for policy, downgrade, override or CLI questions. A fixed policy wins over automatic selection. Record explicit user overrides and reasons. No automatic downgrade without authorization.

## Hard Failures

Fail the Architecture Gate regardless of the total score when the change introduces:

- a new circular production dependency
- an unapproved reverse-layer or forbidden-boundary dependency
- domain/application code importing transport, UI, ORM session, concrete database, or vendor SDK details
- presentation code owning business rules plus direct persistence or transport mechanics
- a cross-feature import that bypasses the target feature's public API

Legacy violations outside the changed path do not expand scope automatically. Block new violations and record touched legacy constraints.
