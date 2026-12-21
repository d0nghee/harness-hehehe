---
name: resolve
description: Investigate and fix one focused bug, regression, or failing check with Codex as the primary debugger. Use a reproduce-trace-minimal-patch-focused-test loop; switch to full-resolve for any High Risk trigger or when the discovered work becomes a feature, spans multiple deployable subsystems, changes migrations or public contracts, or needs the complete delivery pipeline.
---

# hehehe:resolve

Use this for one bug, regression, or failing command. It is a focused repair loop, not the complete feature-delivery and release-readiness pipeline.

Fix the root cause within scope. Do not add unrequested features, dependencies, public API changes, or infrastructure. Include only what correctness, security, and verification require. If the requested interface already delivers the behavior, propose optional environment variables, flags, configuration keys or entry points separately. Add one only if requested or required by an existing contract. Check the final diff for extra public controls.

## Workflow

Decide the route using the checks below before loading any sibling skill. When step 1 is skipped, do not read `resume` or its references. Load other skills only when their step applies. If a required check is uncertain, use step 1.

**High Risk** takes precedence for auth, security, migrations, backfills, destructive or billable effects, data loss, shared writes, concurrency, public API contracts or multiple deployable subsystems. Sharing a file across app instances counts as shared writes. High Risk work is never Small, however few lines or files it touches.

Before editing or whenever risk changes, route High Risk work to `hehehe:full-resolve`. Check for an active run, required isolation or delivery, HEHEHE_VERIFICATION_BASE, and .hehehe/verification-policy.json both on disk and in HEAD history (run `git log --full-history -1 --format=%H HEAD -- .hehehe/verification-policy.json` with `GIT_NO_REPLACE_OBJECTS=1`). Check `git rev-parse --is-shallow-repository` and rule out nonempty grafts via `git rev-parse --git-path info/grafts`. Treat incomplete history or a failed check as uncertain. For a clear local low-risk repair in an existing pattern with a safe workspace and none of those requirements, skip step 1 and run steps 2–6 directly. Run all required project checks, review the diff, validate any affected UI in the browser, report evidence and limitations, then stop. Reassess before expanding scope. When uncertain or when a run is required, start at step 1.

1. Use `hehehe:resume` in automatic mode. It selects or reuses the matching task workspace, assigns runtime identity, and initializes or resumes the matching run before edits.
2. Reproduce or inspect the failure in the selected workspace.
3. Trace the responsible code path.
4. Patch the smallest correct area.
5. Add or update focused tests when useful.
6. Rerun the failing check and nearby checks.

If the fix becomes a non-trivial application change, use the applicable `hehehe:backend-architecture` or `hehehe:frontend-architecture` skill before expanding the patch. Use `hehehe:architecture-metrics` to select the project profile, then apply its thresholds to the final diff.

Switch to `hehehe:full-resolve` when the discovered work is no longer one focused repair—for example, it becomes a new feature, affects multiple deployable subsystems, changes a migration or public contract, or requires complete browser, review, documentation, and release-readiness gates. Preserve the same `hehehe:resume` workspace and run when switching.

Use `hehehe:observability` when the failure crosses a browser, API, backend, database, or external-service boundary. Use existing facilities only unless the user or project contract requires instrumentation. Where available, correlate the failing request with protected backend evidence, and preserve stable error responses instead of exposing the underlying exception.

Use Claude only for a second opinion if the root cause remains ambiguous after Codex investigation.
