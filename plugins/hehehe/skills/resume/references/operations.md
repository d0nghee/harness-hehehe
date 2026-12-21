# Explicit workspace operations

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

Optional workspace overrides are `--branch`, `--path`, `--date YYYYMMDD`, `--port-base`, and `--port-span`. `create` requires `--allow-dirty-source` when the source worktree is dirty. Supply it only after verifying those changes are unrelated and recording that they will be excluded.

Workspace-isolation and run-state scripts do not commit, stash, patch, merge, push, start services, create databases, remove worktrees, or delete branches. The separate delivery script explicitly integrates committed sources, owns its disposable staging checkout, and updates the local target only under exact user approval. It never pushes or retires task worktrees.

## Retirement Gate

Never retire automatically. When the user explicitly requests it:

1. Verify the exact registered path and branch with `git worktree list --porcelain`.
2. Verify the worktree is clean.
3. Verify required commits are merged, pushed, or otherwise preserved according to the stated workflow.
4. Stop only task-owned processes and Compose projects.
5. Remove the worktree without `--force`.
6. Delete the branch only under separate explicit authority.

Preserve the workspace when any condition is uncertain.
