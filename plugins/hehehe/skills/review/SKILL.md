---
name: review
description: Perform a focused code review with findings first, prioritizing bugs, regressions, security issues, and missing tests. Also use for a multi-perspective review of an important PR or broad change, and for evaluating or scoring completed work against requested behavior.
---

# hehehe:review

For High Risk application review, run the installed architecture-metrics script `node <scripts>/project-profile.mjs --project <root> --json --review backend` (use `frontend` or `both` as applicable). Read the returned guidance. Cite each skill and its SHA-256 prefix, the reviewed revision or diff, and a concrete file/line showing how the boundary behaves. A digest identifies the guidance only. If the profile checkout differs from the review target, verify applicability or mark it unverified. Missing guidance or code evidence means unverified.

For read-only review, report in the reply only. Do not change the checkout or run files. Reuse returned guidance without reading the same skills twice.

**High Risk** takes precedence for auth, security, migrations, backfills, destructive or billable effects, data loss, shared writes, concurrency, public API contracts or multiple deployable subsystems. Sharing a file across app instances counts as shared writes. High Risk work is never Small, however few lines or files it touches.

Classify the actual diff before selecting checks. For High Risk application changes, load the applicable architecture skill and `hehehe:architecture-metrics` even for one line. Report the trigger, profile source and boundary evidence after findings. If required evidence is unavailable, report the gap as unverified. Skip profiling for low-risk local changes within existing boundaries when policy permits and explain why. For profiled changes follow the local review rule in `hehehe:architecture-metrics`. Only numeric coupling may be omitted under that rule. Always inspect correctness and security.

Output order:

1. Findings by severity with file and line references.
2. Open questions or assumptions.
3. Brief change summary only after findings.
4. Test gaps or residual risks.

For every review, even when scoring is skipped:

- If the requested interface already delivers the behavior, flag unrequested environment variables, flags, configuration keys or entry points separately. Check the final diff for extra public controls.
- For new public entry points, check repeated calls and independent instances. For shared mutable resources, test concurrent writes across instances for lost updates and retries after failure where applicable. Check call order before asynchronous lookup and equivalent paths before creation and across replacement (dangling file symlinks, parent symlinks, Windows junctions or case aliases). Reopen and compare with every acknowledged write. Report a reproduced loss of a write that was reported as successful as a defect. A documented limit closes it only for a boundary the code cannot own, such as separate processes; otherwise the code must serialize the writes or reject the second user explicitly if the contract permits it. State the supported boundary.
- Flag unrequested features and instrumentation. Treat missing logs or correlation as defects only when required by the request or project contract.
- `hehehe:observability` contract violations on affected paths: unstable or missing error codes, raw internal failures exposed to clients, duplicate or unstructured error logging, missing required request correlation, or sensitive data in logs

For applicable non-trivial, High Risk or policy-required frontend or backend reviews, use `hehehe:architecture-metrics` and include:

- the project profile score, selected Lite/Standard/Strict profile, and selection source
- when scored, the selected profile's pass, improve, and fail ranges
- automated or raw dependency evidence available from the repository
- structural hard failures
- local review rationale or the highest 0-10 coupling score across changed architectural units
- when scored, evidence for every non-zero dimension

When architecture review applies to backend work, also use `hehehe:backend-architecture` and include:

- responsibility-boundary or dependency-direction violations as findings
- unsafe or misplaced ORM/raw-SQL usage
- hotspot-trigger observations only when they represent multiple responsibilities or measurable test/change-locality risk

When architecture review applies to frontend work, also use `hehehe:frontend-architecture` and include:

- FSD layer, slice, or public-API violations
- state, API, transport, auth, storage, or vendor details in the wrong owner
- a new styling system that violates the Tailwind default without an explicit user override

Treat structural hard failures as blocking in every profile. When scored, apply the selected profile's coupling thresholds; for its improve range, recommend the smallest boundary improvement or document why the scoped exception is safer. Do not demand classes, slices, interfaces, repositories, or file splitting mechanically.

For high-risk diffs, only when permitted and available, ask Claude for an independent challenge review, then verify each finding locally.

## Multi-perspective review

For an important PR or broad change, review from each perspective that applies: correctness, architecture, security, tests, UX, and operational readiness. If sub-agents are available, bounded read-only perspectives may run in parallel. Codex consolidates the findings and removes duplicates.

## Evaluating completed work

When asked to evaluate or score finished work, also judge correctness against the requested behavior, missing edge cases, test and build coverage, maintainability, and UI workflow quality when relevant.

Every finding leads with severity and a file reference. Do not include speculative issues that are not grounded in code. Claude findings are advisory until Codex checks the code.
