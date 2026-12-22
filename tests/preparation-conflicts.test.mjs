import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { prepareDelivery, verifyDelivery, mergeDelivery, finishDelivery, deliveryStatus } from "../plugins/hehehe/skills/resume/scripts/delivery.mjs";
import { reviewBranch, git, put, commit, approve, fixture, interrupt } from "./preparation-fixture.mjs";

test("failure to persist the first intent leaves refs/checkouts unchanged and prepare can retry", (t) => {
  const f = fixture(t); interrupt(f, "before-intent");
  assert.equal(deliveryStatus(f.root).status, "unconfigured");
  assert.equal(fs.existsSync(f.reviewPath), false);
  assert.equal(git(f.root, "rev-parse", "main"), f.base);
  assert.equal(prepareDelivery(f.options).status, "awaiting_approval");
});

test("a previously unregistered main checkout recovers with the same fixed path", (t) => {
  const f = fixture(t, "existing-main"); interrupt(f, "after-detach");
  const state = finishDelivery(f.root);
  assert.equal(state.review_path, f.reviewPath);
  assert.equal(state.status, "awaiting_approval");
  assert.equal(git(f.root, "rev-parse", "main"), f.base);
});

test("recovered replacement invalidates old approval and still requires present fresh results", (t) => {
  const f = fixture(t, "replacement"); interrupt(f, "before-integrated");
  const state = finishDelivery(f.root);
  assert.notEqual(state.request_id, f.previous.request_id);
  assert.throws(() => mergeDelivery(f.root), /external user approval/);
  approve(state);
  const now = Date.now; Date.now = () => now() + 3_601_000;
  try { assert.throws(() => mergeDelivery(f.root), /receipt expired/); }
  finally { Date.now = now; }
  const store = path.join(f.root, ".git/hehehe-verification");
  for (const file of fs.readdirSync(store).filter((name) => name.endsWith(".json"))) fs.unlinkSync(path.join(store, file));
  assert.throws(() => mergeDelivery(f.root), /verification has not run/);
  verifyDelivery(f.root);
  assert.equal(mergeDelivery(f.root).main_head, f.candidate);
});

test("preparation recovery preserves dirty checkouts and refuses foreign branches/refs and moved main", (t) => {
  const f = fixture(t); interrupt(f, "before-integrated");
  const before = fs.readFileSync(f.metadata);
  put(f.reviewPath, "feature.txt", "user change\n");
  assert.throws(() => finishDelivery(f.root), /clean committed workspace/);
  assert.equal(fs.readFileSync(path.join(f.reviewPath, "feature.txt"), "utf8"), "user change\n");
  git(f.reviewPath, "restore", "feature.txt");
  git(f.reviewPath, "switch", "-c", "user/other");
  assert.throws(() => finishDelivery(f.root), /review checkout changed/);
  git(f.reviewPath, "switch", reviewBranch);
  git(f.root, "update-ref", `refs/heads/${reviewBranch}`, f.base, f.candidate);
  assert.throws(() => finishDelivery(f.root), /review ref changed/);
  git(f.root, "update-ref", `refs/heads/${reviewBranch}`, f.candidate, f.base);
  git(f.root, "update-ref", "refs/heads/main", f.candidate, f.base);
  assert.throws(() => finishDelivery(f.root), /target moved during preparation/);
  git(f.root, "update-ref", "refs/heads/main", f.base, f.candidate);
  assert.deepEqual(fs.readFileSync(f.metadata), before);
  assert.equal(finishDelivery(f.root).status, "awaiting_approval");
});

test("prepare retry cannot silently substitute changed sources or grant bootstrap authority", (t) => {
  const f = fixture(t); interrupt(f, "after-intent");
  const pending = deliveryStatus(f.root);
  commit(f.root, "later.txt", "later source\n");
  assert.throws(() => prepareDelivery(f.options), /interrupted preparation is frozen/);
  assert.throws(() => prepareDelivery({ project: f.root, bootstrapReview: true }), /bootstrap cannot replace a trusted/);
  assert.equal(finishDelivery(f.root).candidate, pending.candidate);
  assert.equal(git(f.root, "rev-parse", "main"), f.base);
});

test("verification failure after preparation recovery blocks merge", (t) => {
  const f = fixture(t);
  commit(f.root, "broken.txt", "fail check\n");
  interrupt(f, "before-integrated");
  assert.throws(() => finishDelivery(f.root), /integrated verification failed/);
  const state = deliveryStatus(f.root); approve(state);
  assert.equal(state.status, "verification_failed");
  assert.throws(() => mergeDelivery(f.root), /only a verified/);
  assert.equal(git(f.root, "rev-parse", "main"), f.base);
});

test("recovery cannot authorize protected input changes", (t) => {
  const f = fixture(t);
  const candidate = commit(f.root, "package.json", '{"version":"2.0.0"}\n');
  interrupt(f, "before-integrated");
  assert.throws(() => finishDelivery(f.root), /protected verification inputs changed/);
  assert.equal(deliveryStatus(f.root).status, "integrated");
  assert.equal(process.env.HEHEHE_VERIFICATION_APPROVED_HEAD, undefined);
  process.env.HEHEHE_VERIFICATION_APPROVED_HEAD = candidate; // Explicit fixture operator approval.
  assert.equal(verifyDelivery(f.root).status, "awaiting_approval");
  assert.equal(git(f.root, "rev-parse", "main"), f.base);
});

test("recovered first-policy preparation remains provisional until exact bootstrap approval", (t) => {
  const f = fixture(t, "bootstrap"); interrupt(f, "after-intent");
  const state = finishDelivery(f.root); approve(state);
  assert.equal(state.verification_mode, "bootstrap_provisional");
  assert.throws(() => mergeDelivery(f.root), /explicit external bootstrap approval/);
  process.env.HEHEHE_DELIVERY_BOOTSTRAP_APPROVED = state.request_id;
  assert.equal(mergeDelivery(f.root).status, "merged");
});

test("malformed preparation metadata fails before touching the fixed review location", (t) => {
  const f = fixture(t); interrupt(f, "after-intent");
  const state = deliveryStatus(f.root);
  state.preparation.previous_review = "HEAD";
  fs.writeFileSync(f.metadata, JSON.stringify(state));
  assert.throws(() => finishDelivery(f.root), /unsupported preparation recovery state/);
  assert.equal(fs.existsSync(f.reviewPath), false);
  assert.equal(git(f.root, "rev-parse", "main"), f.base);
});

test("an occupied unregistered review path is preserved during first-preparation recovery", (t) => {
  const f = fixture(t); interrupt(f, "after-intent");
  fs.mkdirSync(f.reviewPath); put(f.reviewPath, "personal.txt", "new user content");
  assert.throws(() => finishDelivery(f.root), /review checkout is missing or occupied/);
  assert.equal(fs.readFileSync(path.join(f.reviewPath, "personal.txt"), "utf8"), "new user content");
  assert.equal(deliveryStatus(f.root).status, "preparing");
  assert.equal(git(f.root, "rev-parse", "main"), f.base);
});
