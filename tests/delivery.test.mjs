import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { mergeDelivery, deliveryStatus } from "../plugins/hehehe/skills/resume/scripts/delivery.mjs";
import { git, commit, fixture, approve } from "./delivery-fixture.mjs";

test("integration publishes one verified review checkout without moving main", (t) => {
  const f = fixture(t);
  const state = f.prepare();
  assert.equal(state.status, "awaiting_approval");
  assert.equal(state.review_path, f.reviewPath);
  assert.equal(git(f.reviewPath, "rev-parse", "HEAD"), state.candidate);
  assert.equal(git(f.root, "rev-parse", "main"), f.base);
  assert.equal(fs.readFileSync(path.join(f.reviewPath, "feature.txt"), "utf8"), "feature\n");
  assert.equal(deliveryStatus(f.root).request_id, state.request_id);
  assert.throws(() => mergeDelivery(f.root), /external user approval/);
  assert.equal(git(f.root, "rev-parse", "main"), f.base);
});

test("exact approval fast-forwards main and leaves the same review path on main", (t) => {
  const f = fixture(t);
  const state = f.prepare();
  approve(state);
  const merged = mergeDelivery(f.root);
  assert.equal(merged.status, "merged");
  assert.equal(git(f.root, "rev-parse", "main"), state.candidate);
  assert.equal(git(f.reviewPath, "branch", "--show-current"), "main");
  assert.equal(git(f.reviewPath, "status", "--porcelain"), "");
});

test("approval cannot authorize another candidate, target or request", (t) => {
  const f = fixture(t);
  const state = f.prepare();
  approve(state);
  process.env.HEHEHE_DELIVERY_APPROVAL_ID = "old-approval";
  assert.throws(() => mergeDelivery(f.root), /external user approval/);
  assert.equal(git(f.root, "rev-parse", "main"), f.base);
});

test("a pending review is frozen and its location cannot drift", (t) => {
  const f = fixture(t);
  const state = f.prepare();
  assert.throws(() => f.prepare(), /pending review is frozen/);
  assert.throws(() => f.prepare({ reviewPath: path.join(path.dirname(f.root), "another"), replaceCandidate: state.candidate }), /pinned/);
  assert.equal(git(f.reviewPath, "rev-parse", "HEAD"), state.candidate);
});

test("failed integrated checks cannot be approved or merged", (t) => {
  const f = fixture(t);
  commit(f.root, "broken.txt", "bad\n");
  assert.throws(() => f.prepare(), /integrated verification failed/);
  const state = deliveryStatus(f.root);
  assert.equal(state.status, "verification_failed");
  approve(state);
  assert.throws(() => mergeDelivery(f.root), /only a verified/);
  assert.equal(git(f.root, "rev-parse", "main"), f.base);
});

test("dirty or changed review content blocks merge despite approval", (t) => {
  const f = fixture(t);
  const state = f.prepare();
  approve(state);
  fs.writeFileSync(path.join(f.reviewPath, "feature.txt"), "changed after review\n");
  assert.throws(() => mergeDelivery(f.root), /clean committed workspace/);
  assert.equal(git(f.root, "rev-parse", "main"), f.base);
});

test("main advancement invalidates an outstanding approval", (t) => {
  const f = fixture(t);
  const state = f.prepare();
  approve(state);
  git(f.root, "update-ref", "refs/heads/main", state.candidate, f.base);
  assert.throws(() => mergeDelivery(f.root), /target moved/);
});

test("multiple agent branches are merged and verified as one candidate", (t) => {
  const f = fixture(t);
  git(f.root, "switch", "-c", "task/other", f.base);
  commit(f.root, "other.txt", "other agent\n");
  const state = f.prepare({ sources: ["task/feature", "task/other"] });
  assert.equal(state.source_commits.length, 2);
  assert.equal(fs.readFileSync(path.join(f.reviewPath, "other.txt"), "utf8"), "other agent\n");
  assert.equal(fs.readFileSync(path.join(f.reviewPath, "feature.txt"), "utf8"), "feature\n");
  assert.equal(git(f.root, "rev-parse", "main"), f.base);
});

test("merge conflicts leave main and existing review untouched", (t) => {
  const f = fixture(t);
  commit(f.root, "base.txt", "agent A\n");
  git(f.root, "switch", "-c", "task/conflict", f.base);
  commit(f.root, "base.txt", "agent B\n");
  assert.throws(() => f.prepare({ sources: ["task/feature", "task/conflict"] }), /source integration failed/);
  assert.equal(git(f.root, "rev-parse", "main"), f.base);
  assert.equal(fs.existsSync(f.reviewPath), false);
});

test("uncommitted source work is never silently omitted", (t) => {
  const f = fixture(t);
  fs.writeFileSync(path.join(f.root, "feature.txt"), "not committed\n");
  assert.throws(() => f.prepare(), /clean committed workspace/);
  assert.equal(fs.existsSync(f.reviewPath), false);
});

test("first-baseline preview is provisional and requires separate bootstrap approval", (t) => {
  const f = fixture(t, true);
  const state = f.prepare();
  assert.equal(state.verification_mode, "bootstrap_provisional");
  approve(state);
  assert.throws(() => mergeDelivery(f.root), /explicit external bootstrap approval/);
  assert.equal(git(f.root, "rev-parse", "main"), f.base);
  process.env.HEHEHE_DELIVERY_BOOTSTRAP_APPROVED = state.request_id;
  assert.equal(mergeDelivery(f.root).status, "merged");
  assert.equal(git(f.reviewPath, "branch", "--show-current"), "main");
});

test("bootstrap cannot be used to bypass an established target policy", (t) => {
  const f = fixture(t);
  assert.throws(() => f.prepare({ bootstrapReview: true }), /cannot bypass/);
  delete process.env.HEHEHE_VERIFICATION_BASE;
  assert.throws(() => f.prepare(), /trusted baseline required/);
});
