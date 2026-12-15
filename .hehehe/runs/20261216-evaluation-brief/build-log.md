# Build Log

- Read how Agent Deck hands work between agents (`send_task` with an instruction that points to files by path; the first line of a result carries `판정: 통과|실패|확인 불가`). The brief's report format uses that exact verdict wording.
- Added `plugins/hehehe/skills/full-resolve/references/evaluation-brief.md`: writing principles, the nine-section Korean document format, and the hand-off procedure for when the user asks for it.
- Added the "Evaluation brief" step to `full-resolve` after the review and fix loop; renumbered the later steps and made the final report name the brief's path.
- `subagent-resolve`: the lead writes the brief for the integrated result. `hehehe`: listed the new run artifact.
- Left `resume/scripts/run-state.mjs` untouched (protected path). The brief is written by the agent following the skill, not created by the script.
- Documented in README (both languages), USAGE and CHANGELOG. Added `tests/evaluation-brief.test.mjs`.
