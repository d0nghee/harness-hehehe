---
name: resume
description: Manage the complete task workspace and durable run-state lifecycle for hehehe. Use when starting non-trivial work, selecting or creating a task branch and Git worktree, isolating local ports/logs/Compose/database identities, resuming after interruption or compaction, inspecting status, recording progress or blockers, completing a verified run, or explicitly retiring a preserved task workspace.
---

# hehehe:resume

Use task identity as the single key for both its physical Git workspace and logical hehehe run. A date may label a generated directory but never defines a new task or forces a new worktree.

Resolve both scripts relative to this `SKILL.md`:

- `scripts/worktree-isolation.mjs`: read-only planning/status and safe task-worktree creation
- `scripts/run-state.mjs`: the only writer for `.hehehe/current.json` and run `state.json`
- `scripts/verification-policy.mjs` and `scripts/verification-runner.mjs`: trusted policy selection, protected inputs, deterministic execution and completion evidence
- `scripts/delivery.mjs`: one fixed integrated review checkout, verification, exact user approval and local main delivery
- `scripts/verification-baseline.mjs`: explicit old/new baseline review and separately approved post-delivery promotion; never automatic HEAD trust

Read a reference only when its condition holds; none of them is needed for ordinary work in a repository that has not adopted these features.

- [references/isolation-policy.md](references/isolation-policy.md): before creating or retiring a worktree.
- [references/verification-policy.md](references/verification-policy.md): only in a gated repository (see Completion Modes), before verification or completion.
- [references/integration-delivery.md](references/integration-delivery.md): only when integrated delivery is requested or configured.
- [references/release-delivery.md](references/release-delivery.md): only when a configured release lifecycle or a publication request is in scope.

## Completion Modes

When a policy or pinned base is absent, incomplete or unreadable Git history cannot prove non-adoption. Restore full history and retry before claiming ungated completion.

The trusted completion gate is opt-in per repository. `run-state.mjs` decides the mode; do not choose it yourself.

- **Gated**: the repository has adopted `.hehehe/verification-policy.json` (in the working tree or anywhere in the history of HEAD), or the operator/CI supplied `HEHEHE_VERIFICATION_BASE`. `verify` runs every policy-required check against the pinned base and `complete` succeeds only with passing, complete, fresh evidence. Never select a weaker base, approve a policy change yourself, substitute a handwritten pass report, or delete the policy to leave this mode; deletion does not release the gate.
- **Ungated**: no policy was ever adopted and no base is supplied. `verify` reports `ungated` and runs nothing, and `complete` records `verification.mode: "ungated"`. The project's own checks are then the only verification: run the typecheck, lint, tests and build that apply, record their real outcomes in `checks.md`, and complete only when they pass or each gap is disclosed to the user. Say in the final report that the trusted gate was not applied.

Adopting the gate is an owner decision made outside a task, by committing a reviewed policy. Do not add a policy as part of unrelated work.

## Modes

Infer the first explicit mode; use `auto` when none is supplied.

- `auto`: reuse a matching workspace and run, or prepare a justified workspace and initialize a new run.
- `init`: select the workspace first, then initialize run state inside it.
- `resume`: confirm task/workspace identity and continue from the recorded next step.
- `status`: report Git/worktree/runtime identity plus active run state without mutation.
- `advance`: record a verified phase transition or actionable blocker.
- `verify`: in a gated repository, run every policy-required check and generate code-bound evidence; failed, missing, skipped, expired, or stale evidence cannot authorize completion. In an ungated repository it only reports that mode.
- `complete`: complete the run only after required evidence passes (gated) or the project's own checks are run and recorded (ungated); preserve its worktree.
- `retire`: after explicit user intent, verify clean and integrated state before removing a worktree; never delete its branch automatically.

`status` is read-only. `auto` does not require a new worktree for a small continuation in the current matching workspace.

## Deterministic Commands

Workspace:

```text
node scripts/worktree-isolation.mjs plan --project <root> --task "<identity>" [--json]
node scripts/worktree-isolation.mjs create --project <root> --task "<identity>" [--base <ref>] [--json]
node scripts/worktree-isolation.mjs status --project <root> [--task "<identity>"] [--json]
```

Run state:

```text
node scripts/run-state.mjs init --project <selected-worktree> --goal "<goal>"
node scripts/run-state.mjs status --project <selected-worktree> --json
node scripts/run-state.mjs advance --project <selected-worktree> --phase <phase> --next "<next step>"
node scripts/run-state.mjs advance --project <selected-worktree> --phase blocked --status blocked --next "<actionable blocker>"
node scripts/run-state.mjs complete --project <selected-worktree>
```

Before `complete`, run `node scripts/run-state.mjs verify --project <selected-worktree> --json` and read the mode it reports. In a gated repository, required checks come from the externally pinned baseline, never from AI-authored done criteria; existing protected tests, commands, policy and gate changes require a separately reviewed baseline update. Keep proposals in the diff and report the blocked completion; do not weaken checks to make it green.

Allowed phases are `intake`, `plan`, `architecture`, `build`, `verify`, `review`, `cleanup`, `docs`, `preflight`, and `blocked`; blocked phase and status must agree. Resolve a blocker before returning to an active phase. No force-complete or legacy exemption is available.

Optional workspace overrides are `--branch`, `--path`, `--date YYYYMMDD`, `--port-base`, and `--port-span`. `create` requires `--allow-dirty-source` when the source worktree is dirty. Supply it only after verifying those changes are unrelated and recording that they will be excluded.

Workspace-isolation and run-state scripts do not commit, stash, patch, merge, push, start services, create databases, remove worktrees, or delete branches. The separate delivery script explicitly integrates committed sources, owns its disposable staging checkout, and updates the local target only under exact user approval. It never pushes or retires task worktrees.

## Workspace Decision

Reuse the current or registered task worktree when the request continues its active branch and changes.

Resolve a matching task in this order: exact recorded task identity and branch; exact active-run goal plus recorded branch/worktree; then the current active run only when the user explicitly asks to continue it. Do not select by a merely similar name. If more than one candidate remains, report their task identity, branch, worktree, and run phase and require a choice before mutation.

Create or reuse a dedicated task worktree when any apply:

- another implementation may proceed in parallel
- the current worktree contains unrelated uncommitted changes
- the task is non-trivial, long-lived, high-risk, or likely to need review as one branch
- application, test, log, Compose, or development-database processes could collide

Never create another date-labelled worktree when the task branch is already registered.

## Automatic Lifecycle

1. Read applicable `AGENTS.md`, run workspace `status`, inspect the current diff, and identify whether this is the same task.
2. Run workspace `plan` and record the branch, worktree, committed base, dirty source paths, and runtime identity.
3. If isolation is justified, inspect every dirty path and run workspace `create` from the intended committed base. Never move source changes silently.
4. Change into the selected worktree before reading, initializing, or updating run state.
5. Read run status. Resume only when the goal, branch, and worktree match; otherwise initialize a new run.
6. Read done criteria, build log, checks, and final report. Verify recorded claims against files and command output. Init/status also returns optional advisory `memory_context`; inspect relevant experience sources using `hehehe:experience-memory`, while reading current rules and verification policy independently. Init refreshes the cache; status remains read-only.
7. Continue from `next_step` and advance state after each material phase transition.
8. Keep apps, logs, Compose projects, and optional development databases scoped to the recorded runtime identity. Probe the suggested port before binding.
9. Before final verification, use `hehehe:experience-memory` to record a useful resolved lesson when one exists. Complete only when required evidence passes; after success, completion refreshes the optional experience index. Memory failures are reported without changing the gate outcome. Preserve the workspace for review, commit, merge, or an explicit retirement request.

For `hehehe:subagent-resolve`, select one task worktree before spawning agents. Agents share it unless the user explicitly requests a separate multi-branch integration strategy.

When integrated delivery is requested or already configured, the lead must commit only inspected in-scope changes, run `delivery.mjs prepare`, and hand off its fixed review path, candidate, verification and approval request. Do not stop at scattered worktrees or a patch export. A pending candidate stays frozen. After the user's approval, refresh expired evidence if needed, run the approval-bound merge, and verify that the same directory is clean on the target branch before reporting main delivery. Never infer approval from a previous candidate, passing tests or this workflow being enabled.

If candidate publication stops in `preparing`, repeat the same `prepare` or run `finish` to recover the exact recorded candidate/request before verification. Recovery never replaces dirty user content, accepts moved sources/main, grants approval or moves main. Resolve a dead-process mutation lock explicitly before retrying; do not steal it.

## Retirement Gate

Never retire automatically. When the user explicitly requests it:

1. Verify the exact registered path and branch with `git worktree list --porcelain`.
2. Verify the worktree is clean.
3. Verify required commits are merged, pushed, or otherwise preserved according to the stated workflow.
4. Stop only task-owned processes and Compose projects.
5. Remove the worktree without `--force`.
6. Delete the branch only under separate explicit authority.

Preserve the workspace when any condition is uncertain.

## Completion Record

Record the workspace decision, task branch and path, committed base, excluded dirty paths, runtime identifiers, run ID and phase, verification location, final status, and retirement status.
