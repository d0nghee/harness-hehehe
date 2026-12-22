import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import cp from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
import test from "node:test";
import { prepareRelease, publishRelease, releasePlan, verifyRelease } from "../scripts/release-lifecycle.mjs";
import { git, put, commit, fixture, approve, gateway } from "./release-fixture.mjs";

test("plan reports pending package changes and version bump without claiming external release success", async (t) => {
  const f = fixture(t, { bump: false });
  const plan = await releasePlan(f.root);
  assert.equal(plan.status, "release_pending"); assert.equal(plan.external_state, "unchecked");
  assert.equal(plan.version_bump_required, true); assert.ok(plan.changes.changed.includes("index.js"));
  await assert.rejects(prepareRelease(f.root), /version bump required/);
});

test("prepare freezes canonical source, ignores pack hooks and produces a reproducible request", async (t) => {
  const f = fixture(t);
  const first = await prepareRelease(f.root);
  assert.match(first.request_id, /^release-[a-f0-9]{24}$/); assert.equal(first.status, "prepared");
  assert.equal(first.release_policy.mode, "trusted"); assert.equal(first.head, f.head);
  assert.ok(first.artifact.files.some((file) => file.path === "index.js"));
  assert.equal(first.artifact.files.some((file) => file.path === "not-approved.txt"), false);
  const second = await prepareRelease(f.root);
  assert.equal(second.request_id, first.request_id); assert.deepEqual(fs.readFileSync(second.artifact.path), fs.readFileSync(first.artifact.path));
});

test("header-only tarball changes remain pending even when all packaged file content is unchanged", async (t) => {
  const f = fixture(t, { bump: false });
  git(f.root, "restore", "--source", f.base, "--", "package.json", "plugins/hehehe/.codex-plugin/plugin.json", "index.js", "CHANGELOG.md");
  put(f.root, "non-package-note.txt", "source change outside the package\n"); commit(f.root, "unchanged package payload");
  const unchanged = await releasePlan(f.root);
  assert.equal(unchanged.artifact_changed, false);
  assert.equal(unchanged.status, "no_package_changes");
  const original = cp.spawnSync;
  let packs = 0;
  cp.spawnSync = (command, args, options) => {
    const result = original(command, args, options);
    if (command === process.execPath && args.includes("pack") && result.status === 0 && ++packs === 2) {
      const report = JSON.parse(result.stdout)[0];
      const file = path.join(args[args.indexOf("--pack-destination") + 1], report.filename);
      const bytes = fs.readFileSync(file);
      assert.deepEqual([...bytes.subarray(0, 2)], [0x1f, 0x8b]);
      bytes[9] ^= 1; // Gzip OS/header metadata changes; uncompressed tar/file bytes remain identical.
      fs.writeFileSync(file, bytes);
    }
    return result;
  };
  syncBuiltinESMExports();
  let changed;
  try { changed = await releasePlan(f.root); }
  finally { cp.spawnSync = original; syncBuiltinESMExports(); }
  assert.equal(packs, 2);
  assert.deepEqual(changed.changes, { added: [], deleted: [], changed: [] });
  assert.equal(changed.artifact_changed, true);
  assert.equal(changed.status, "release_pending");
});

test("provisional release policy cannot authorize verify or any gateway access", async (t) => {
  const f = fixture(t, { adopt: false }), record = await prepareRelease(f.root), remote = gateway(record);
  assert.equal(record.release_policy.mode, "provisional");
  await assert.rejects(verifyRelease(f.root, record.request_id), /provisional/);
  approve(record);
  await assert.rejects(publishRelease(f.root, record.request_id, remote.api), /provisional/);
  assert.deepEqual(remote.state.calls, []);
});

test("missing or failed verification and every exact-approval mismatch block writes", async (t) => {
  const f = fixture(t), record = await prepareRelease(f.root), remote = gateway(record);
  approve(record); await assert.rejects(publishRelease(f.root, record.request_id, remote.api), /verification is missing/);
  await verifyRelease(f.root, record.request_id);
  for (const name of ["HEHEHE_RELEASE_APPROVED_HEAD", "HEHEHE_RELEASE_APPROVED_VERSION", "HEHEHE_RELEASE_APPROVAL_ID", "HEHEHE_RELEASE_APPROVED_INTEGRITY"]) {
    const before = process.env[name]; process.env[name] = "wrong";
    await assert.rejects(publishRelease(f.root, record.request_id, remote.api), /external release approval/); process.env[name] = before;
  }
  assert.deepEqual(remote.state.calls, []);
  const bad = fixture(t, { broken: true }), badRecord = await prepareRelease(bad.root);
  await assert.rejects(verifyRelease(bad.root, badRecord.request_id), /verification failed/);
  approve(badRecord); const badRemote = gateway(badRecord);
  await assert.rejects(publishRelease(bad.root, badRecord.request_id, badRemote.api), /verification is missing or failed/);
  assert.deepEqual(badRemote.state.calls, []);
});
