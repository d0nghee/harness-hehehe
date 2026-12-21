# Repeated optional Node checks

Use this during an active run for **additional**, deterministic local checks likely to repeat. Always run requested commands, build requirements, verification policy, CI, release and delivery checks directly. A helper result is advisory and cannot complete a run. Do not use it for read-only work, external state, side effects, untrusted code, checks with stricter freshness rules, or tests depending on time, network, Git metadata, workflow records or files outside this checkout.

From the project root, resolve the helper relative to this skill. Pass explicit relative JS, MJS or CJS files. For example:

```text
node <skill>/scripts/optional-checks.mjs syntax src/store.mjs test/store.test.mjs --test test/store.test.mjs
```

Batch both kinds as shown to avoid repeated startup. For syntax alone omit the suffix starting at `--test`. For tests alone use `test test/store.test.mjs`. Reuse the same arguments at review or cleanup if the check is needed again. Read each JSON line. Record the execution ID, outcome and coverage once in the active checks log. Cite that ID for `reused` or `joined` results. A join means another invocation finished the work while this one waited. A `joined-failure` exits unsuccessfully with the original ID. Only a waiter that observed that attempt with matching inputs may share the failure. A new call retries. `executed` means a fresh passing run. `uncached` means the check ran but the result cannot be reused. Inspect stderr and the exit status. Stop on errors and resolve failures. On unavailable helper, interrupted lock, or unsupported input use the original command directly. Do not remove another process's lock.

- Syntax batches prioritize misses and run Node's syntax check per changed file. Module classification includes enclosing package manifests.
- Test mode runs the named files together using Node's TAP reporter. Any change in the local tree invalidates the group, including untracked files, dependency contents and fixtures. The root Git directory, active pointer and run records are excluded. External module search directories and linked, unreadable or oversized trees (over 4,096 entries or 32 MiB) disable reuse. Avoid this mode on large trees. Skips, TODOs, file-only TAP results (including paths with `#`), incomplete counts and failures cannot yield a cached pass.
- Successful results expire after five minutes. Keys include run identity, command, helper, Node runtime and environment. The runner checks file identity, modification and change timestamps alongside content so an edit and restore can invalidate a pass. Use direct checks on filesystems without reliable change timestamps. Matching commands coordinate through an exclusive directory. Failed attempts invalidate previous passes. Only compact metadata lives in the active run's `optional-checks/` directory. Never treat that writable data as trusted evidence.
