---
name: full-resolve
description: "Risk-based Codex-first end-to-end implementation for features, broad changes, and High Risk repairs of any size."
---

# hehehe:full-resolve

Use for end-to-end implementation. Use `hehehe:resolve` instead for a focused repair only when no High Risk trigger applies.

Fix the root cause within scope. Do not add unrequested features, dependencies, public API changes, or infrastructure. Include only what correctness, security, and verification require. If the requested interface already delivers the behavior, propose optional environment variables, flags, configuration keys or entry points separately. Add one only if requested or required by an existing contract. Check the final diff for extra public controls.

## Choose the path before loading supporting skills

Inspect the request, local rules, workspace and code. Load each skill or reference only when its step applies. Preserve trusted verification and delivery rules on every path.

- **High Risk** takes precedence for auth, security, migrations, backfills, destructive or billable effects, data loss, shared writes, concurrency, public API contracts or multiple deployable subsystems. Sharing a file across app instances counts as shared writes. High Risk work is never Small, however few lines or files it touches. Require the pipeline and plan, plus architecture review for application changes.
- **Small** includes a clear new feature following an existing pattern in one component with focused tests, no new cross-boundary dependency and no High Risk trigger. Example: filter an existing local list.
- **Standard** covers everything else. Use the pipeline below. Reclassify immediately when risk changes and complete newly required steps before continuing.

Check for an active run, required isolation or delivery, HEHEHE_VERIFICATION_BASE, and .hehehe/verification-policy.json both on disk and in HEAD history (run `git log --full-history -1 --format=%H HEAD -- .hehehe/verification-policy.json` with `GIT_NO_REPLACE_OBJECTS=1`). Check `git rev-parse --is-shallow-repository` and rule out nonempty grafts via `git rev-parse --git-path info/grafts`. Treat incomplete history or a failed check as uncertain. Preserve dirty work, isolation and required checks throughout. Use the pipeline for managed runs, verification policies (including prior adoption or a supplied base), integrated delivery, explicit full workflow or evaluation requests. If unsure, use the pipeline.

### Small without a required pipeline

If local rules or architecture policy require review or scoring, use the pipeline. Otherwise stay in this skill without loading resume, architecture, memory or templates. Confirm workspace safety and acceptance criteria. Implement, run focused tests and required checks, validate affected UI with `hehehe:browser-validate`, then review scope, correctness, security and public entry points (step 8). Fix and retest. Use existing diagnostics and safe errors. Add instrumentation only when requested or required by the project contract. Skip architecture scoring, run artifacts, experience notes and evaluation briefs unless requested. Report evidence and limitations, then stop.

## Pipeline

Load supporting skills only at their step, once per version. Never preload later steps at intake. Batch independent reads and wait for commands (yield_time_ms 30000 where supported). Preserve ordered advances, timeouts and exit codes. Stop dependent work on failure. Parse full results locally. Show decisions, counts (including skips), warnings and actionable failure lines. Keep failure evidence. Never dump passing logs, full JSON or unchanged files into context.

1. **Workspace and run**: use `hehehe:resume` in automatic mode before editing. Exclude dirty source changes.
2. **Intake**: read run artifacts. Verify relevant memory records with `hehehe:experience-memory`. Report advisory unavailability once. Check `hehehe:repository-knowledge` in maintained repos.
3. **Plan gate**: Never skip for High Risk. Use `done-criteria.md` as the plan before editing. Record scope, constraints, integrations and one row per observable invariant and test (E1, E2, ...). Ask only about unresolved scope or authority. For shared writes reuse existing transactions or queues. Trace two callers through coordinated read, validation, atomic save, retry and reopen. Include equivalent paths before creation and across replacement.
4. **Architecture gate**: skip local work within existing boundaries unless High Risk or required. For applicable application changes use `hehehe:architecture-metrics`: load the matching skill and run the profile instead of recording the gate from memory. Read `hehehe:frontend-architecture` or `hehehe:backend-architecture` here, both for cross-stack work. Require fresh, parseable `.hehehe/architecture-profile.json` matching --write output. Never substitute an inferred profile. Record boundaries. For eligible automatic Lite/0 local changes skip numeric coupling only, keeping hard failures and risk review. Otherwise apply thresholds.
5. **Build**: preserve boundaries, protect errors and add relevant tests. Cover risks in durable regression tests first, including step 8. For shared files test ordered overlapping calls, independent instances, corruption, failure then retry and equivalent paths before creation and across replacement (junctions, symlinks, case aliases). Reopen and check every acknowledged write. Default new frontend work to FSD and Tailwind. Use `hehehe:observability` for runtime investigation. Add instrumentation only when requested or required by the project contract.
6. **Build gate**: run applicable typecheck, lint, tests, build and framework checks. Record each execution by ID in `checks.md` with command, input identities (no secrets), result and gaps. Mark superseded results. Fix root causes. During iteration rerun failures and affected checks first. Reuse only a current, side-effect-free optional pass from this run with verified identical source including untracked inputs, tests, command, dependencies, environment and fixtures. Rerun on changes, uncertainty or expiration under project rules. This never replaces required checks, fresh review, verify or delivery.
7. **Browser validation**: use `hehehe:browser-validate` for affected UI in isolation. Capture page, console and request errors, statuses and backend evidence.
8. **Review and fix loop**: check new public entry points for repeated calls and independent instances. For shared state confirm the regression and step 6 evidence cover concurrent writes across instances for lost updates and retries after failures. Add missing regression tests and run them. A write reported as successful must not be lost: if same-process instances share a resource, serialize their writes or reject the second user explicitly when allowed. Document a limit only for a boundary the code cannot own, such as separate processes. Review the actual diff once against criteria, security, complexity and architecture gates. After fixes retest and inspect changed hunks and affected callers. Repeat full review if scope or impact is unclear. For High Risk optionally ask Claude for a narrow independent review under `hehehe:hehehe`. Verify findings, fix and retest until resolved or explicitly out of scope.
9. **Evaluation brief**: skip Small unless requested; a short diff does not make High Risk work Small. For High Risk work, other feature work or explicit requests, write `evaluation-brief.md` (the 평가지시서) in the run directory per [references/evaluation-brief.md](references/evaluation-brief.md). Skip for documentation-only, configuration-only, or one-line changes unless High Risk or requested. Do not start an evaluation or hand the brief to another agent on your own initiative. Evaluation is decided by the user or by the orchestrator the session runs in.
10. **Clean and docs**: use `hehehe:clean`, update docs and run `hehehe:repository-knowledge` auto in maintained repos. Route wider drift to `hehehe:maintain-codebase`.
11. **Complete**: refresh stale briefs. Record workspace, results and justified skips in `checks.md`, then verify and complete the run through `hehehe:resume`. Keep build log and report brief. Cite IDs and give the path of the evaluation brief if written. Preserve the worktree.

## Delivery

Check authorization, injection, secrets and destructive effects. Codex owns judgment. Reviewer approval alone cannot authorize delivery. Completion grants no commit, push, merge, publication or deletion authority. Use `hehehe:pr-loop` for requested PRs, with explicit merge approval. Follow `hehehe:resume` for configured or requested delivery and releases.
