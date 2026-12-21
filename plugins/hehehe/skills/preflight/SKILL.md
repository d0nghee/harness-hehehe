---
name: preflight
description: Audit whether the current code matches the roadmap, done criteria, and requested behavior before shipping.
---

# hehehe:preflight

For High Risk application review, run the installed architecture-metrics script `node <scripts>/project-profile.mjs --project <root> --json --review backend` (use `frontend` or `both` as applicable). Read the returned guidance. Cite each skill and its SHA-256 prefix, the reviewed revision or diff, and a concrete file/line showing how the boundary behaves. A digest identifies the guidance only. If the profile checkout differs from the review target, verify applicability or mark it unverified. Missing guidance or code evidence means unverified.

Use this before release or handoff.

**High Risk** takes precedence for auth, security, migrations, backfills, destructive or billable effects, data loss, shared writes, concurrency, public API contracts or multiple deployable subsystems. Sharing a file across app instances counts as shared writes. High Risk work is never Small, however few lines or files it touches.

Classify the actual diff before selecting checks. For High Risk application changes, load the applicable architecture skill and `hehehe:architecture-metrics` even for one line. Report the trigger, profile source and boundary evidence after findings. If required evidence is unavailable, report the gap as unverified. Skip profiling for low-risk local changes within existing boundaries when policy permits and explain why. For profiled changes follow the local review rule in `hehehe:architecture-metrics`. Only numeric coupling may be omitted under that rule. Always inspect correctness and security.

## Checks

- Compare implementation against the active run's `done-criteria.md`, legacy `.hehehe/done-criteria.md`, roadmap, issue text, or user request.
- Use `hehehe:resume` in `status` mode. Confirm the current branch, registered worktree, runtime identity, and active run match the task record; verify tests ran from that path and unrelated source-worktree changes were not included accidentally.
- Inspect changed files and relevant untouched integration points.
- Run the strongest practical verification commands.
- Use `hehehe:repository-knowledge` in `check` mode. Treat missing baseline, broken links, missing tracked documents, invalid sources, or stale source fingerprints as handoff gaps. Review warnings without inventing documentation.
- When architecture review applies to backend work, use `hehehe:backend-architecture`; for frontend work, use `hehehe:frontend-architecture`. Verify the selected project profile, recorded boundaries, and ownership decisions against the actual diff, then record the `hehehe:architecture-metrics` profile and either local review evidence or full coupling report.
- Use `hehehe:observability` in `check` and, when executable, `verify` mode for affected workflows. Confirm runtime errors are explained, client error responses are safe and stable, required structured backend evidence is correlatable, and full-stack tooling was not made a default dependency.
- For UI, perform browser validation if available.
- When handing off an existing PR, use `hehehe:pr-loop` in `status` mode and verify its ready gate against the exact remote head SHA. Do not infer that local green checks mean the PR is merge-ready.
- For read-only review, report in the reply only. Do not create or update run files or fix issues. For writable handoffs, list gaps in the active run's `final-report.md`; without a run, create a report only when explicitly requested or required by project rules.

If `--autofix` or equivalent intent is present, Codex fixes confirmed gaps directly. Claude can be used for a skeptical second pass, but Codex verifies every finding.

Verify the operator-pinned policy through `hehehe:resume` before completion. AI-authored criteria cannot replace mandatory checks. Report missing trust, protected-input changes, failed/unexecuted checks and expired/source-stale evidence as completion blockers.
