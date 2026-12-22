# Repository architecture overview

## Purpose and runtime

hehehe is a dependency-free Node.js ESM package that distributes a Codex workflow plugin. The installed edition selects the lead for implementation and verification. The other model can provide advisory review when permitted. Node.js 20 or later is required.

## Repository map

| Path | Responsibility |
| --- | --- |
| [`bin/hehehe.mjs`](../../bin/hehehe.mjs) | CLI parsing for installation, uninstallation, and project-profile reporting |
| [`lib/installer.mjs`](../../lib/installer.mjs) | Safe global/plugin and project/skill installation transactions |
| [`lib/claude-edition.mjs`](../../lib/claude-edition.mjs) | Builds the Claude Code edition from `plugins/hehehe`: role inversion, the few sentences a plain swap gets wrong, and exclusion of Codex-only parts. A missing source sentence fails the build |
| [`lib/claude-installer.mjs`](../../lib/claude-installer.mjs) | `install --claude` / `uninstall --claude`: writes the built edition to an owned marketplace directory under `~/.claude/hehehe-marketplace` and registers it through the Claude CLI, never by editing Claude Code settings directly |
| [`lib/confirmation.mjs`](../../lib/confirmation.mjs) | Default-No terminal confirmation and exact-path operator approval for legacy project folder deletion |
| [`plugins/hehehe/`](../../plugins/hehehe/) | Plugin manifest, sorted skill catalog, skills, bundled scripts, references, and workflow templates |
| [`tests/`](../../tests/) | Node test fixtures for installer safety and deterministic bundled scripts |
| [`.github/workflows/quality.yml`](../../.github/workflows/quality.yml) | Pull-request validation plus scheduled package and maintenance audits |
| [`.github/workflows/publish.yml`](../../.github/workflows/publish.yml) | Validation and pending-release reporting on pushes to `main`; publication through an explicitly approved manual dispatch |
| `.hehehe/runs/` | Run-scoped implementation evidence, not long-lived project documentation |

## Installation flows

Global installation copies `plugins/hehehe` to the user plugin directory, updates only the hehehe entry in the personal marketplace, and activates it through the Codex CLI. Project installation validates the catalog, rewrites skill names to the `hehehe:*` namespace, and installs managed skills under `.agents/skills` using locks, journals, staging directories, and recoverable replacement.

The installer must reject unsafe paths, symbolic-link targets, malformed manifests, unmanaged collisions, invalid transaction state, and source/target identity.

Legacy project marketplace migration/removal treats the old plugin folder as a whole managed directory, but requires one explicit deletion decision before changing project skills, state or registrations. The library exposes an immutable `{ target, operation }` plan and requires a confirmation callback returning exactly `true`. The CLI displays the absolute path and whole-folder deletion scope with a default-No prompt; EOF and noninteractive calls reject. An operator-approved noninteractive invocation may bind approval to that exact absolute path via `--confirm-legacy-removal`. Dry runs report the plan without asking or mutating. Missing or unrelated old folders do not require deletion consent, and confirmation is not persisted for future calls. The existing project lock surrounds the decision and operation; its temporary lock metadata is not a payload change.

Global ownership uses a target-bound marker at `.codex-plugin/hehehe-installation.json`, prepared inside the staging payload before replacement. Unmarked older installations require the exact local marketplace entry, valid manifest/skill catalog and no paths outside the bundled payload layout. Git metadata, linked children and linked target/marketplace ancestors fail closed. Missing installations are a removal no-op; foreign or duplicate hehehe registrations are never overwritten. Marked installation directories are managed as a whole, so personal data belongs outside them. The marker is local ownership metadata, not authentication against an unrestricted same-account process.

Real global operations hold one home-specific installer lock under `.agents/.hehehe-global-installer` through ownership validation, payload and marketplace changes, and Codex activation/deactivation. Competing operations fail without mutation; separate homes remain independent and dry runs do not create locks. Global and project operations share lock ownership/recovery mechanics while retaining separate metadata paths. A valid abandoned generation is retired with its evidence; invalid or linked lock state fails closed. This coordinates hehehe commands, not unrelated programs that directly edit the shared marketplace.

Installer settings JSON is committed by renaming an exclusive temporary file over the existing regular file, without first moving away the old JSON. Plugin-directory replacement retains its backup if rollback fails or the target becomes occupied, including when staging cleanup fails. The error reports the preserved path. Successful global retries do not delete separately retained backups; manual restoration must not overwrite an uninspected target. Project operations retain their existing transaction and lock recovery.

## Workflow and knowledge flows

For high-risk application reviews, the read-only profile CLI accepts `--json --review backend`, `frontend` or `both` and reads the corresponding sibling skills from the same installation. Each digest identifies the exact guidance returned. Confirm the target revision and inspect the cited code separately. Missing evidence leaves the review unverified.

Each bundled skill provides focused instructions and may include deterministic scripts or references. Non-trivial workflow execution stores state under `.hehehe/runs/<run-id>/`.

`full-resolve` routes a small, low-risk feature within an existing pattern before loading any supporting skills. When the pipeline is required, it loads instructions at the step that needs them. Numeric coupling, database rules, workspace operations and delivery each have separate references.

The profile CLI sets `local_review_candidate` only for an unconfigured automatic Lite profile scoring zero. The reviewer must also confirm that one unit owns the change, dependencies remain local, tests isolate the behavior and no rule requires scoring. Otherwise use the [coupling rubric](../../plugins/hehehe/skills/architecture-metrics/references/coupling.md). Structural failures always block. Shared writes still require High Risk review and concurrency tests.

For contained changes, `full-resolve` uses `done-criteria.md` as the plan and `checks.md` for verification evidence. The build log tracks decisions and changes. The final report points to results and remaining risks. The [evaluation brief](../../plugins/hehehe/skills/full-resolve/references/evaluation-brief.md) carries each criterion into an independently usable check and defines each command once.

`full-resolve` plans shared writes around the underlying resource. For shared files the initial suite checks overlapping calls in order, independent writers, path aliases, corruption and retry. Reopen and compare acknowledged writes. Review uses the recorded results for coverage and adds missing probes.

The [optional Node runner](../../plugins/hehehe/skills/full-resolve/references/optional-checks.md) shares short-lived results across build, review and cleanup. The CLI owns scheduling, per-command locks and execution. Its input module checks run identity, validates local paths and fingerprints file contents and filesystem revisions. Concurrent callers can share a failure only if they observed the same attempt with matching inputs. Later requests retry. Syntax checks invalidate per file and package scope. Focused tests invalidate across the local tree. The trusted runner never consumes this metadata.

During iteration, start with failed and affected checks. Refer to an optional pass only in the same run with verified unchanged inputs and no side effects. Expired or uncertain results require a rerun. Summarize logs locally, keeping skip counts, warnings and failure evidence. Review edits after cleanup and documentation before handoff. Required checks, trusted verification and independent review still apply.

`browser-validate` is the single public boundary for both direct in-app browser testing and browser validation inside delivery workflows. It owns server/route confirmation, real user interactions, responsive checks, screenshots, console and network evidence, and run-scoped reporting.

`repository-knowledge` keeps long-lived project understanding separate from run history:

```text
Codex semantic inspection
  -> AGENTS.md and indexed docs
  -> deterministic source fingerprints and link checks
  -> .hehehe/knowledge.json
```

Architecture profiles and repository knowledge are independent. Profiles control coupling-gate strictness; repository knowledge provides a common analysis and maintenance baseline.

`experience-memory` adds optional repository-scoped historical context. Curated notes stay with their runs and are the only store: there is no index, cache or database, and no runtime beyond Node and Git. Every recall reads the notes from all registered worktrees, so the feature cannot drift from, corrupt or lock a derived copy. `experience.mjs` owns eligibility, ranking and bounded recall, `source-evidence.mjs` owns safe source reads and repository identity, and the pure `text-contract.mjs` owns field validation, UTC date parsing, the NFKC/lowercase search text and the single tokenizer shared by notes and queries.

Resume init and status return related `memory_context`; completion reports how many notes are eligible. Context is returned to the caller and never persisted into authoritative run state, verification receipts or approval metadata. Recalled data is untrusted, source-checked reference material; it cannot replace current instructions or prove a check passed. Removed source runs/worktrees, changed notes/code, expiry and unmerged source commits exclude records. Oversized results use an explicitly marked compact projection that keeps the exact origin reference. See the [memory skill](../../plugins/hehehe/skills/experience-memory/SKILL.md) and [record reference](../../plugins/hehehe/skills/experience-memory/references/memory-format.md).

Knowledge fingerprints normalize CRLF to LF for valid UTF-8 text without NUL bytes. Git `-text`/binary attributes, invalid UTF-8 and NUL-containing files retain exact bytes; BOM, lone CR and final-newline changes remain visible. One batched attribute query avoids a Git process per file, and folders without Git still support text classification. Unexpected attribute-query failures in repositories are errors. Legacy CRLF-based fingerprints may need one semantic review and explicit re-record after upgrade; checks never silently refresh a fingerprint. Identical LF/CRLF checkouts then share the same document evidence while real content changes remain stale.

`observability` is another independent, task-adaptive baseline:

```text
Browser, application, and test output
  -> safe error responses and stable error codes
  -> structured backend logs and request correlation where required
  -> verification evidence in the run or direct report
```

The default workflow installs no monitoring stack. A containerized Grafana, Loki, Prometheus, Tempo, and OpenTelemetry stack is available only through an explicit `full` request and must not become a host-level or ordinary project dependency.

`resume` owns the complete workspace and run lifecycle before new non-trivial work:

```text
Task identity
  -> stable task branch
  -> registered sibling Git worktree
  -> task-scoped port, logs, Compose project, and optional development database
  -> matching run state inside the selected worktree
  -> verified completion and explicit workspace retirement
```

The task identity, rather than a date, is durable. The deterministic workspace script can plan, create, and inspect worktrees but cannot commit, stash, patch, merge, push, start services, remove worktrees, or delete branches. The run-state script records progress and evidence inside the selected worktree. Dirty source changes remain in place and are excluded only after an explicit acknowledgement; retirement remains a separate explicit gate.

New default labels include the complete task string's hash to avoid mixed-language and truncation collisions. Runtime hashes use the canonical Git common directory and selected branch, keeping ports, logs, Compose and database names stable regardless of the calling checkout. Existing pre-hash branches remain selectable explicitly.

When continuing an existing branch, planner `base_ref`/`base_commit` describe its actual HEAD; `requested_base_ref`/`requested_base_commit` retain the caller's requested starting point separately. Worktree creation confirms that its registered HEAD matches the planned start and never resets an existing branch to a newer main.

The verification boundary is opt-in per repository. `run-state.mjs` treats a repository as gated when `.hehehe/verification-policy.json` exists in the working tree or anywhere in the history of HEAD, or when an operator supplies `HEHEHE_VERIFICATION_BASE`; a run pinned to a base stays gated. Otherwise `verify` reports `ungated`, `complete` records `verification.mode: "ungated"`, and the project's own recorded checks are the only verification. Deleting an adopted policy does not leave gated mode.

Without a current policy or pinned base, shallow or unreadable Git history blocks verification and completion until the history can be checked. A plain non-Git directory or newly initialized empty repository remains eligible for ungated mode. Read-only reviews return their evidence in the reply without writing run reports.

In a gated repository completion has a deterministic verification boundary:

```text
Externally supplied reviewed commit
  -> strict verification policy and protected inputs
  -> required checks selected from the actual diff
  -> command execution and source/HEAD-bound integrity receipt
  -> completion only with passing, complete, fresh evidence
```

`resume/scripts/verification-policy.mjs` owns baseline policy validation, changed-file selection, protected-input checks and source identity. `verification-runner.mjs` owns command execution, TAP summaries, logs and receipt integrity. `run-state.mjs` orchestrates verification and completion with exclusive mutation locking. Existing protected tests and command configuration cannot be relaxed by the task; external exact-head review can authorize committed changes while the old baseline requirements remain in force. AI-authored Markdown and JSON approval fields have no authority.

Source identity checks each existing path component and rejects linked source parents as well as linked files. `verification-baseline.mjs` generates an old/new policy review plan bound to a delivery request. Its post-delivery promotion requires separate exact external approval and fresh old-policy evidence; it records the transition outside source but never silently changes a running pin or launcher. Operators update the approved pin for subsequent runs.

A trusted merged delivery can refresh expired evidence through `delivery.mjs verify` only while the fixed clean target checkout and target ref remain at the exact approved candidate. It preserves merged status and the delivery request, runs the original policy again and cannot grant baseline approval. A failed refresh invalidates prior success and continues to block promotion.

The [verification policy reference](../../plugins/hehehe/skills/resume/references/verification-policy.md) defines bootstrap, operator trust, receipt expiry, source coverage, protected changes, and limitations. `.github/workflows/verification.yml` loads the CI adapter and runner from the trusted PR base and tests the exact PR head without publication credentials. Initial policy adoption, independent approvals and branch protection remain maintainer responsibilities. Local integrity keys and full filesystem access are not an independent security boundary.

The separate local delivery lifecycle lives in `resume/scripts/delivery.mjs`, with Git-common state/locking in `delivery-store.mjs`. It integrates exact task commits in temporary staging, publishes and verifies one repository-pinned review checkout, and freezes the approval candidate. Exact user approval binds the candidate, target base and request ID; a compare-and-swap fast-forward updates local main and the same review directory then checks out main. Failed, stale or changed results cannot authorize delivery. First-policy review is explicitly provisional until separate user approval. See the [integration-delivery reference](../../plugins/hehehe/skills/resume/references/integration-delivery.md). No remote push, publication or task-worktree deletion is implied.

An approved intent journal is saved before updating the target ref. Recovery distinguishes an unchanged target, an already advanced approved candidate, and an unrelated target; it requires exact approval and fresh evidence before completing a ref update that never happened. Doctor checks actual cache payloads and recognizes modern computer-use provider metadata without treating installed skill files as a live execution probe.

Candidate publication has its own `preparing` intent, persisted before checkout/ref mutations. `prepare` retry or `finish` resumes that immutable candidate and request using old/new checkout/ref identities and unchanged target. It can reconcile the recorded detached intermediate state without resetting dirty user changes or accepting unrelated refs, branches or moved source requests. Publication ends at `integrated` before required verification; preparation recovery never updates main or grants approval. Existing main-update recovery remains separate.

`maintain-codebase` and `pr-loop` cover the longer repository and delivery lifecycle:

```text
Scheduled or on-demand maintenance audit
  -> evidence-backed single target
  -> bounded fix and verification
  -> draft maintenance PR when authorized
  -> exact-head CI and review reconciliation
  -> READY or explicitly authorized MERGED state
```

The maintenance audit ranks common source files by size, recent churn, maintenance markers, and active changes without treating those heuristics as deletion proof. The PR loop never bypasses branch protection or merges an unverified head SHA.

## Package invariants

- `package.json` and the plugin manifest declare the same version.
- `skill-catalog.json` is sorted and exactly matches the bundled skill directories.
- The runtime has no external npm dependency.
- Automatic observability reuses project-native facilities; full logs-metrics-traces infrastructure is explicit and containerized.
- Worktree preparation never moves dirty changes or automatically retires a task branch or worktree.
- Maintenance scheduling does not grant mutation or merge authority; committed policies only narrow already authorized actions.
- PR automation verifies the exact remote head and cannot use admin bypass or force push.
- Project installation changes only managed hehehe skills and preserves unrelated skills and plugins.
- The optional reviewer cannot take over implementation or blocking verification.

## Validation and release

Node runs the delivery, preparation recovery and release tests in separate files so independent groups can run in parallel. Each process builds a temporary Git repository once per fixture configuration. Each case copies that initial state into its own directory before creating worktrees or receipts. Tests that change environment variables, the clock or filesystem functions run sequentially within their file.

`npm run validate` uses `scripts/check-syntax.mjs` to syntax-check ESM scripts before running all Node tests, including failure, missing-result, stale-result and policy-weakening completion regressions. The quality workflow also runs `npm pack --dry-run` and the maintenance audit. The separate trusted verification workflow enforces the reviewed policy; require its completion-gate job through repository protections after initial baseline adoption.

Package releases have their own lifecycle. Main pushes validate and report pending changes without publication credentials. `scripts/release-policy.mjs` validates the reviewed policy, `release-lifecycle.mjs` coordinates canonical committed package preparation, source-bound verification, exact approval and Git-common journals, and `release-gateway.mjs` owns npm/GitHub effects behind an injectable boundary. `scripts/release.mjs` is the command-line composition. The explicit manual publication workflow loads these tools from the operator-pinned baseline, checks the approved identities, then publishes the frozen package and reconciles npm bytes, the distribution tag, Git tag and GitHub Release. Missing trusted policy, stale checks and mismatches fail closed. The older metadata-only `publish-status.mjs` helper remains for compatibility and is not release-completion evidence. See the [release runbook](../runbooks/releases.md).

User-facing release history lives in the root `CHANGELOG.md` and GitHub Releases. Both READMEs keep a short footer linking to those records. Release tags point to the source of the corresponding npm version; the recorded npm release date is distinct from the date a retrospective GitHub release note is published.

`scripts/repository-protection.mjs` emits the solo-owner protection plan and audits required GitHub Actions completion-gate binding, strict checks, administrator enforcement, force/deletion restrictions and active quality/verification workflows. It does not mutate settings or grant approval. Operational boundaries and baseline promotion are documented in the [solo-owner delivery runbook](../runbooks/solo-owner-delivery.md); a single unrestricted administrator credential does not separate human and AI authority. CHANGELOG.md is included in future npm packages.
