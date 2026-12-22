import assert from "node:assert/strict";
import test from "node:test";
import { prepareDelivery, verifyDelivery, mergeDelivery, finishDelivery, deliveryStatus } from "../plugins/hehehe/skills/resume/scripts/delivery.mjs";
import { reviewBranch, git, fixture, interrupt } from "./preparation-fixture.mjs";

for (const scenario of ["initial", "next"]) {
  const phases = scenario === "initial"
    ? ["after-intent", "after-worktree", "after-ref", "before-integrated"]
    : ["after-intent", "after-detach", "after-ref", "after-checkout", "before-integrated"];
  test(`${scenario} preparation survives repeated interruptions at every publication boundary`, (t) => {
    const f = fixture(t, scenario);
    let request;
    for (const phase of phases) {
      interrupt(f, phase);
      const pending = deliveryStatus(f.root);
      request ??= pending.request_id;
      assert.equal(pending.status, "preparing");
      assert.equal(pending.candidate, f.candidate);
      assert.equal(pending.request_id, request, phase);
      assert.equal(git(f.root, "rev-parse", "main"), f.targetBase);
      assert.throws(() => verifyDelivery(f.root), /preparation was interrupted/);
      assert.throws(() => mergeDelivery(f.root), /only a verified/);
    }
    const recovered = scenario === "initial" ? finishDelivery(f.root) : prepareDelivery(f.options);
    assert.equal(recovered.request_id, request);
    assert.equal(recovered.candidate, f.candidate);
    assert.equal(recovered.status, "awaiting_approval");
    assert.equal(git(f.reviewPath, "branch", "--show-current"), reviewBranch);
    assert.equal(git(f.reviewPath, "status", "--porcelain"), "");
    assert.equal(git(f.root, "rev-parse", "main"), f.targetBase);
  });
}
