# Done Criteria

## Goal

After a feature is implemented with `hehehe:full-resolve`, the lead agent writes an evaluation brief (평가지시서) that an independent evaluator agent can follow without having seen the conversation. The harness stops at writing it; an orchestrator such as Agent Deck, or the user, decides whether it is evaluated and by whom.

## Expected Behavior

1. `full-resolve` has an "Evaluation brief" step after the review and fix loop and before cleanup. It names the file `evaluation-brief.md` in the run directory and links the format reference.
2. The reference defines a fixed Korean document format: target and commit, what was built, scope, permissions, how to run, evaluation items derived from the done criteria, checks already run, known limits, report format.
3. The report format fixes the first-line verdict to `판정: 통과`, `판정: 실패` or `판정: 확인 불가`, which is what Agent Deck reads from a returned result.
4. The skill and the reference both forbid starting an evaluation or handing off on the agent's own initiative. Hand-off is described only for the case where the user asked for it and a hand-off tool exists.
5. The step is skipped for documentation-only, configuration-only and one-line changes, and `resolve` (one focused bug) does not write a brief.
6. `subagent-resolve` makes the lead, not the workers, write the brief for the integrated result.
7. The Claude Code edition ships the same reference unchanged.

## In Scope

- `plugins/hehehe/skills/full-resolve/SKILL.md` and its new `references/evaluation-brief.md`
- One-line additions in `subagent-resolve` and `hehehe` skills
- `README.md`, `README.en.md`, `USAGE.md`, `CHANGELOG.md`
- `tests/evaluation-brief.test.mjs`

## Out of Scope

- Scripts under `plugins/hehehe/skills/resume/scripts/**` (protected; `run-state.mjs` does not create the brief file)
- Any change to Agent Deck
- Running an evaluation automatically
- A version bump or release

## Verification

- `node scripts/check-syntax.mjs`
- `node claude-plugin/build.mjs --check`
- `node --test` (full suite, run from a copy outside the Desktop folder on this machine)

## Workspace Isolation

- Decision (current/reuse/create): current checkout, new branch
- Task identity and branch: `feat/evaluation-brief`
- Worktree path: `C:\Users\user\Desktop\hehehe-review`
- Base ref and commit: `main` at `d07272c`
- Source dirty paths excluded: none
- Runtime workspace ID and port: not applicable (no service)
- Log directory / Compose project / development database: not applicable
- Retirement status: preserved unless explicitly requested

## Repository Knowledge

- Initial freshness (FRESH/WARN/STALE): STALE before this change (pre-existing; fingerprints not refreshed)
- Knowledge documents affected: none
- Durable decisions promoted: none
- Final freshness: unchanged

## Architecture

- Not applicable: documentation and skill instructions only, no application code.
