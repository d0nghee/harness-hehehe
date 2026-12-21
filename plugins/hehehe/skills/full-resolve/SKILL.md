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
- **Small** requires a clear local change within one component, an existing pattern, focused verification and no High Risk trigger. Example: filter an existing local list.
- **Standard** covers everything else. Use the pipeline below. Reclassify immediately when risk changes and complete newly required steps before continuing.

Check for an active run, required isolation or delivery, HEHEHE_VERIFICATION_BASE, and .hehehe/verification-policy.json both on disk and in HEAD history (run `git log --full-history -1 --format=%H HEAD -- .hehehe/verification-policy.json` with `GIT_NO_REPLACE_OBJECTS=1`). Check `git rev-parse --is-shallow-repository` and rule out nonempty grafts via `git rev-parse --git-path info/grafts`. Treat incomplete history or a failed check as uncertain. Preserve dirty work, isolation and required checks throughout. Use the pipeline for managed runs, verification policies (including prior adoption or a supplied base), integrated delivery, explicit full workflow or evaluation requests. If unsure, use the pipeline.

### Small without a required pipeline

Confirm workspace safety and acceptance criteria. Implement, run focused tests and required checks, validate affected UI with `hehehe:browser-validate`, then review scope, correctness, security and public entry points (step 8). Fix and retest. Use existing diagnostics and safe errors. Add instrumentation only when requested or required by the project contract. Skip architecture scoring, run artifacts, experience notes and evaluation briefs unless requested. Report evidence and limitations, then stop.

## Pipeline

Batch independent work. For noninteractive checks, wait for completion in the same tool call when possible. If supported, set yield_time_ms to 30000 for the outer call and shell, including waits. Avoid short polling. Keep timeouts, ordered phase advances and every required script and check. Pause dependent steps on failure.

Group applicable skill reads at intake. Read each version once per run. Use plain output for planning and advances. Parse JSON locally. Return decisions, counts, warnings and evidence paths. Retain failure details. Avoid repeating state, passing logs and code.

For a contained change, including High Risk, give each artifact a distinct purpose. Prefer the simplest design that satisfies the contract. Revisit a decision when evidence, inputs or scope change. Cover a risk in a durable regression test first. Add separate probes for uncovered risks or required independent checks. Keep all mandatory verification and retests.

- `done-criteria.md` doubles as the plan. Use one short row per criterion (E1, E2, …, observable invariant, test), plus scope, constraints, boundaries and thresholds. For one unit aim for 10 lines, expanding as needed for completeness.
- `checks.md` owns workspace identity, commands, outcomes, gate evidence and gaps. Refer to criterion IDs. Keep `build-log.md` to decisions and changes, `final-report.md` to outcome, remaining risks and evidence paths. Aim for 1–3 lines each for these last two. Expand for required evidence.
- Use short direct commands. Avoid regenerating shell helpers, repeated setup or long inline test programs. If advisory memory is unavailable, record and report it once. Keep required memory steps. Investigate further only if it affects the task or a required gate.

1. **Workspace and run**: use `hehehe:resume` in automatic mode before editing. Never move dirty source changes into the selected workspace.
2. **Intake**: read run artifacts and record scope, behavior, constraints and checks in `done-criteria.md`. Verify any memory context against sources with `hehehe:experience-memory`. For maintained repos run `hehehe:repository-knowledge` check (missing baseline does not block edits).
3. **Plan gate**: Never skip for High Risk. Before editing settle scope, invariants, integrations, acceptance criteria and checks. Ask only about unresolved scope or authority. Coordinate shared read-modify-save by resource. Account for equivalent paths before creation and across replacement (junctions, symlinks, case aliases). For file persistence prefer existing transaction support. Otherwise resolve the destination under coordination, validate current contents, publish atomically and let a failed operation leave the next retry usable.
4. **Architecture gate**: skip local changes within existing boundaries unless High Risk or policy requires review. For applicable frontend/backend changes use `hehehe:frontend-architecture` and/or `hehehe:backend-architecture` with `hehehe:architecture-metrics`: load the matching skill and run the profile instead of recording the gate from memory. Require fresh, parseable `.hehehe/architecture-profile.json` matching --write output. Never substitute an inferred profile. Record boundaries and thresholds in done criteria.
5. **Build**: preserve boundaries, add relevant tests and protect internal errors. Patch focused changes and tests together. Include step 8 early. For shared files test corruption, retry and concurrent writes via equivalent paths. Reopen and check all acknowledged writes. Use FSD and Tailwind for new frontend work unless overridden. Use existing diagnostics or `hehehe:observability` for runtime investigation. Add instrumentation only when requested or required by the project contract.
6. **Build gate**: run applicable typecheck, lint, tests, build and framework checks. Record results in `checks.md`. Fix root causes and rerun failures.
7. **Browser validation**: use `hehehe:browser-validate` on the isolated app for affected UI. Capture page and console errors, failed requests and status codes; correlate with available backend evidence.
8. **Review and fix loop**: check new public entry points for repeated calls and independent instances. For shared state test concurrent writes across instances for lost updates and retries after failures. A write reported as successful must not be lost: if same-process instances share a resource, serialize their writes or reject the second user explicitly when allowed. Keep a regression test. Document a limit only for a boundary the code cannot own, such as separate processes. Review the diff and tests against done criteria, security, complexity and applicable architecture gates. Retest after changes. For High Risk optionally ask Claude for a narrow independent review under `hehehe:hehehe`. Verify findings, fix and retest until resolved or explicitly out of scope.
9. **Evaluation brief**: skip Small unless requested; a short diff does not make High Risk work Small. For High Risk work, other feature work or explicit requests, write `evaluation-brief.md` (the 평가지시서) in the run directory per [references/evaluation-brief.md](references/evaluation-brief.md). Skip for documentation-only, configuration-only, or one-line changes unless High Risk or requested. Do not start an evaluation or hand the brief to another agent on your own initiative. Evaluation is decided by the user or by the orchestrator the session runs in.
10. **Clean and docs**: use `hehehe:clean`, update affected docs and run `hehehe:repository-knowledge` auto in maintained repositories. Route repo-wide drift to `hehehe:maintain-codebase`.
11. **Complete**: update any stale brief. Record workspace, results and skipped steps with reasons in `checks.md`, then verify and complete the run through `hehehe:resume`. Write the final report and give the path of the evaluation brief if written. Preserve the worktree.

## Delivery

On every path, preserve trusted verification and delivery rules. Check authorization, injection, secrets and destructive effects. Codex owns final judgment; reviewer approval alone cannot authorize delivery. Completion grants no authority to commit, push, merge, publish or delete branches or worktrees.

Use `hehehe:pr-loop` for requested PR delivery, with explicit approval for merge mode. Follow `hehehe:resume` for required or requested integrated delivery and releases.
