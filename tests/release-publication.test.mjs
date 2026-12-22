import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { prepareRelease, publishRelease, releaseStatus, verifyRelease } from "../scripts/release-lifecycle.mjs";
import { validateReleasePolicy } from "../scripts/release-policy.mjs";
import { git, put, policy, fixture, approve, gateway } from "./release-fixture.mjs";

test("expired receipts, source changes and changed artifacts block publication", async (t) => {
  const f = fixture(t), record = await prepareRelease(f.root); await verifyRelease(f.root, record.request_id); approve(record);
  const remote = gateway(record), now = Date.now; Date.now = () => now() + 3_601_000;
  try { await assert.rejects(publishRelease(f.root, record.request_id, remote.api), /receipt expired/); } finally { Date.now = now; }
  put(f.root, "index.js", "source changed\n"); await assert.rejects(publishRelease(f.root, record.request_id, remote.api), /clean committed source/);
  git(f.root, "restore", "index.js");
  fs.appendFileSync(record.artifact.path, "tampered"); await assert.rejects(publishRelease(f.root, record.request_id, remote.api), /artifact changed/);
  assert.deepEqual(remote.state.calls, []);
});

test("every external conflict is detected before npm or other publication writes", async (t) => {
  const f = fixture(t), record = await prepareRelease(f.root); await verifyRelease(f.root, record.request_id); approve(record);
  for (const change of [
    (s) => { s.main = "0".repeat(40); },
    (s) => { s.tag = { sha: "0".repeat(40) }; },
    (s) => { s.tag = { sha: record.head }; s.github = { tag: record.tag, body: "wrong", draft: false, prerelease: false }; },
    (s) => { s.npm = { name: record.name, version: record.version, integrity: record.artifact.integrity, bytes: Buffer.from("different bytes") }; },
    (s) => { s.latest = "9.0.0"; },
  ]) {
    const remote = gateway(record); change(remote.state);
    await assert.rejects(publishRelease(f.root, record.request_id, remote.api), /remote main|conflicts|different source/);
    assert.deepEqual(remote.state.calls, []);
  }
});

test("partial npm/GitHub failure resumes the same immutable request without republishing", async (t) => {
  const f = fixture(t), record = await prepareRelease(f.root); await verifyRelease(f.root, record.request_id); approve(record);
  const remote = gateway(record); remote.state.failGithub = true;
  await assert.rejects(publishRelease(f.root, record.request_id, remote.api), /simulated GitHub outage/);
  assert.equal((await releaseStatus(f.root, record.request_id)).status, "partial");
  const refreshed = await verifyRelease(f.root, record.request_id); assert.equal(refreshed.status, "partial");
  remote.state.failGithub = false;
  const final = await publishRelease(f.root, record.request_id, remote.api);
  assert.equal(final.status, "released"); assert.equal(final.request_id, record.request_id);
  assert.deepEqual(remote.state.calls, ["npm", "tag", "github", "github"]);
  await publishRelease(f.root, record.request_id, remote.api);
  assert.deepEqual(remote.state.calls, ["npm", "tag", "github", "github"]);
});

test("same-request reconstruction after an exact source tag succeeds; another request cannot reuse it", async (t) => {
  const f = fixture(t), record = await prepareRelease(f.root);
  git(f.root, "tag", record.tag);
  const releaseDirectory = path.join(f.root, ".git/hehehe-release"); fs.rmSync(releaseDirectory, { recursive: true });
  await assert.rejects(prepareRelease(f.root), /version bump required/);
  await assert.rejects(prepareRelease(f.root, { resumeRequestId: "release-" + "0".repeat(24) }), /does not match/);
  const recovered = await prepareRelease(f.root, { resumeRequestId: record.request_id });
  assert.equal(recovered.request_id, record.request_id); assert.equal(recovered.artifact.integrity, record.artifact.integrity);
});

test("signed release journal rejects metadata edits and policy schema rejects publication exceptions", async (t) => {
  const f = fixture(t), record = await prepareRelease(f.root);
  const statePath = path.join(f.root, ".git/hehehe-release/requests", record.request_id, "state.json");
  const envelope = JSON.parse(fs.readFileSync(statePath)); envelope.record.status = "released"; fs.writeFileSync(statePath, JSON.stringify(envelope));
  await assert.rejects(releaseStatus(f.root, record.request_id), /integrity check failed/);
  assert.throws(() => validateReleasePolicy({ ...policy, allow_ai_publish: true }), /unsupported release policy/);
  assert.throws(() => validateReleasePolicy({ ...policy, repository: "../repo" }), /unsupported release policy/);
});
