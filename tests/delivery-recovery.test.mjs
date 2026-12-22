import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { verifyDelivery, mergeDelivery, finishDelivery, deliveryStatus } from "../plugins/hehehe/skills/resume/scripts/delivery.mjs";
import { policy, approvalNames, git, commit, fixture, approve } from "./delivery-fixture.mjs";

test("next task reuses the same review path and preserves main until approval", (t) => {
  const f = fixture(t);
  const first = f.prepare();
  approve(first);
  mergeDelivery(f.root);
  commit(f.root, "next.txt", "next task\n");
  const next = f.prepare();
  assert.equal(next.review_path, first.review_path);
  assert.notEqual(next.candidate, first.candidate);
  assert.notEqual(next.request_id, first.request_id);
  assert.equal(git(f.root, "rev-parse", "main"), first.candidate);
  assert.throws(() => mergeDelivery(f.root), /external user approval/);
});

test("reverification is possible without changing the candidate or approval identity", (t) => {
  const f = fixture(t);
  const state = f.prepare();
  const checked = verifyDelivery(f.root);
  assert.equal(checked.candidate, state.candidate);
  assert.equal(checked.request_id, state.request_id);
  assert.equal(checked.status, "awaiting_approval");
});

test("existing main checkout can be the single fixed review directory", (t) => {
  const f = fixture(t);
  git(f.root, "switch", "main");
  const state = f.prepare({ reviewPath: f.root });
  assert.equal(state.review_path, f.root);
  assert.equal(git(f.root, "rev-parse", "main"), f.base);
  approve(state);
  assert.equal(mergeDelivery(f.root).status, "merged");
  assert.equal(git(f.root, "branch", "--show-current"), "main");
});

test("expired delivery evidence blocks merge until the unchanged candidate is reverified", (t) => {
  const f = fixture(t);
  const ActualDate = Date;
  let clock = ActualDate.now();
  // Keep generated receipt timestamps and age checks on one monotonic test
  // clock. Process/Git startup may take longer than this fixture's lifetime.
  globalThis.Date = class extends ActualDate {
    constructor(...values) { super(...(values.length ? values : [clock])); }
    static now() { return clock; }
  };
  try {
    const shortPolicy = { ...policy, max_age_seconds: 3 };
    git(f.root, "switch", "main");
    const base = commit(f.root, ".hehehe/verification-policy.json", JSON.stringify(shortPolicy));
    git(f.root, "switch", "task/feature");
    git(f.root, "merge", "--no-edit", "main");
    process.env.HEHEHE_VERIFICATION_BASE = base;
    const state = f.prepare();
    approve(state);
    clock += 3100;
    assert.throws(() => mergeDelivery(f.root), /receipt expired/);
    assert.equal(git(f.root, "rev-parse", "main"), base);
    const refreshed = verifyDelivery(f.root);
    assert.equal(refreshed.request_id, state.request_id);
    assert.equal(refreshed.candidate, state.candidate);
    assert.ok(Date.parse(refreshed.verified_at) > Date.parse(state.verified_at));
    assert.equal(Date.parse(refreshed.verified_at), clock);
    assert.equal(mergeDelivery(f.root).status, "merged");
  } finally { globalThis.Date = ActualDate; }
});

test("dirty review is never overwritten during interrupted-checkout recovery", (t) => {
  const f = fixture(t);
  const state = f.prepare();
  git(f.root, "update-ref", "refs/heads/main", state.candidate, f.base);
  const metadata = path.join(f.root, ".git/hehehe-delivery/state.json");
  fs.writeFileSync(metadata, JSON.stringify({ ...state, status: "main_updated_checkout_pending", approved_candidate: state.candidate }));
  fs.writeFileSync(path.join(f.reviewPath, "feature.txt"), "manual edits\n");
  assert.throws(() => finishDelivery(f.root), /clean committed workspace/);
  git(f.reviewPath, "restore", "feature.txt");
  assert.equal(finishDelivery(f.root).status, "merged");
  assert.equal(git(f.reviewPath, "branch", "--show-current"), "main");
});

test("a failed journal update after main advancement can finish the approved checkout", (t) => {
  const f = fixture(t);
  const state = f.prepare();
  approve(state);
  const rename = fs.renameSync;
  let injected = false;
  fs.renameSync = (from, to) => {
    if (!injected && path.basename(to) === "state.json" && git(f.root, "rev-parse", "main") === state.candidate) {
      injected = true;
      throw new Error("injected journal failure after ref update");
    }
    return rename(from, to);
  };
  try { assert.throws(() => mergeDelivery(f.root), /injected journal failure/); }
  finally { fs.renameSync = rename; }
  assert.equal(deliveryStatus(f.root).status, "approved_update_pending");
  assert.equal(git(f.root, "rev-parse", "main"), state.candidate);
  approvalNames.filter((name) => name.startsWith("HEHEHE_DELIVERY")).forEach((name) => delete process.env[name]);
  assert.equal(finishDelivery(f.root).status, "merged");
  assert.equal(git(f.reviewPath, "branch", "--show-current"), "main");
});

test("a crash after intent but before ref update requires exact approval and evidence on recovery", (t) => {
  const f = fixture(t);
  const state = f.prepare();
  approve(state);
  const rename = fs.renameSync;
  let injected = false;
  fs.renameSync = (from, to) => {
    const intent = path.basename(to) === "state.json" && JSON.parse(fs.readFileSync(from, "utf8")).status === "approved_update_pending";
    const result = rename(from, to);
    if (!injected && intent) { injected = true; throw new Error("injected interruption after intent"); }
    return result;
  };
  try { assert.throws(() => mergeDelivery(f.root), /injected interruption/); }
  finally { fs.renameSync = rename; }
  assert.equal(git(f.root, "rev-parse", "main"), f.base);
  delete process.env.HEHEHE_DELIVERY_APPROVAL_ID;
  assert.throws(() => finishDelivery(f.root), /exact external user approval/);
  approve(state);
  assert.equal(finishDelivery(f.root).status, "merged");
  assert.equal(git(f.reviewPath, "rev-parse", "HEAD"), state.candidate);
});

test("pending ref recovery still rejects expired or missing verification", (t) => {
  const f = fixture(t);
  const state = f.prepare();
  approve(state);
  const metadata = path.join(f.root, ".git/hehehe-delivery/state.json");
  fs.writeFileSync(metadata, JSON.stringify({ ...state, status: "approved_update_pending", approved_candidate: state.candidate }));
  const now = Date.now;
  Date.now = () => now() + 3_601_000;
  try { assert.throws(() => finishDelivery(f.root), /receipt expired/); }
  finally { Date.now = now; }
  const receipts = path.join(f.root, ".git/hehehe-verification");
  for (const file of fs.readdirSync(receipts).filter((file) => file.endsWith(".json"))) fs.unlinkSync(path.join(receipts, file));
  assert.throws(() => finishDelivery(f.root), /verification has not run/);
  assert.equal(git(f.root, "rev-parse", "main"), f.base);
});

test("pending ref recovery never replaces an independently advanced target", (t) => {
  const f = fixture(t);
  const state = f.prepare();
  approve(state);
  const metadata = path.join(f.root, ".git/hehehe-delivery/state.json");
  fs.writeFileSync(metadata, JSON.stringify({ ...state, status: "approved_update_pending", approved_candidate: state.candidate }));
  const moved = commit(f.root, "independent.txt", "independent advancement\n");
  git(f.root, "update-ref", "refs/heads/main", moved, f.base);
  assert.throws(() => finishDelivery(f.root), /identities changed/);
  assert.equal(git(f.root, "rev-parse", "main"), moved);
});
