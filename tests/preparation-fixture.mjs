import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import childProcess from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
import { prepareDelivery, mergeDelivery } from "../plugins/hehehe/skills/resume/scripts/delivery.mjs";
import { repositoryFactory } from "./repository-fixture.mjs";

const names = ["HEHEHE_VERIFICATION_BASE", "HEHEHE_VERIFICATION_APPROVED_HEAD", "HEHEHE_DELIVERY_APPROVED_HEAD",
  "HEHEHE_DELIVERY_APPROVED_TARGET", "HEHEHE_DELIVERY_APPROVAL_ID", "HEHEHE_DELIVERY_BOOTSTRAP_APPROVED"];
const reviewBranch = "integration/hehehe-review";
const policy = { schema_version: 1, max_age_seconds: 3600,
  checks: [{ id: "contract", command: ["$node", "-e", 'if(require("fs").existsSync("broken.txt"))process.exit(1)'], kind: "exit", timeout_ms: 5000 }],
  always_required: ["contract"], change_rules: [], protected_paths: ["package.json", "tests/**"] };
function git(root, ...args) {
  return childProcess.execFileSync("git", ["-C", root, ...args], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }).trim();
}
function put(root, file, text) { const target = path.join(root, file); fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, text); }
function commit(root, file, text) {
  put(root, file, text); git(root, "add", file); git(root, "commit", "-m", "fixture"); return git(root, "rev-parse", "HEAD");
}
function approve(state) {
  process.env.HEHEHE_DELIVERY_APPROVED_HEAD = state.candidate;
  process.env.HEHEHE_DELIVERY_APPROVED_TARGET = state.target_base;
  process.env.HEHEHE_DELIVERY_APPROVAL_ID = state.request_id;
}
const makeRepo = repositoryFactory((root, bootstrap) => {
  git(root, "init", "-b", "main"); git(root, "config", "user.name", "Preparation Test");
  git(root, "config", "user.email", "preparation@example.test"); git(root, "config", "core.autocrlf", "false");
  put(root, "package.json", '{"version":"1.0.0"}\n');
  if (!bootstrap) put(root, ".hehehe/verification-policy.json", JSON.stringify(policy));
  git(root, "add", "."); git(root, "commit", "-m", "baseline");
  const base = git(root, "rev-parse", "HEAD");
  git(root, "switch", "-c", "task/feature");
  if (bootstrap) put(root, ".hehehe/verification-policy.json", JSON.stringify(policy));
  put(root, "feature.txt", "feature\n"); git(root, "add", "."); git(root, "commit", "-m", "feature");
  return { base };
});

function fixture(t, scenario = "initial") {
  const saved = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  const container = fs.mkdtempSync(path.join(os.tmpdir(), "hehehe-prepare-recovery-"));
  t.after(() => {
    names.forEach((name) => { if (saved[name] === undefined) delete process.env[name]; else process.env[name] = saved[name]; });
    fs.rmSync(container, { recursive: true, force: true });
  });
  names.forEach((name) => delete process.env[name]);
  const root = path.join(container, "source");
  const reviewPath = path.join(container, "review");
  const { base } = makeRepo(root, scenario === "bootstrap");
  if (scenario !== "bootstrap") process.env.HEHEHE_VERIFICATION_BASE = base;
  const options = { project: root, target: "main", reviewPath, sources: ["task/feature"], bootstrapReview: scenario === "bootstrap" };
  let previous = null;
  if (["next", "replacement"].includes(scenario)) {
    previous = prepareDelivery(options); approve(previous);
    if (scenario === "next") mergeDelivery(root);
    else options.replaceCandidate = previous.candidate;
    commit(root, "next.txt", "next candidate\n");
  }
  if (scenario === "existing-main") git(root, "worktree", "add", reviewPath, "main");
  const candidate = git(root, "rev-parse", "HEAD");
  const targetBase = git(root, "rev-parse", "main");
  return { root, reviewPath, options, previous, candidate, base, targetBase,
    metadata: path.join(root, ".git/hehehe-delivery/state.json") };
}

function interrupt(f, phase) {
  const rename = fs.renameSync;
  const exec = childProcess.execFileSync;
  let fired = false;
  function fail() { fired = true; throw new Error(`injected preparation interruption: ${phase}`); }
  fs.renameSync = (from, to) => {
    if (!fired && path.resolve(to) === path.resolve(f.metadata)) {
      const record = JSON.parse(fs.readFileSync(from));
      if (phase === "before-intent" && record.status === "preparing") fail();
      if (phase === "after-intent" && record.status === "preparing") { rename(from, to); fail(); }
      if (phase === "before-integrated" && record.status === "integrated") fail();
    }
    return rename(from, to);
  };
  childProcess.execFileSync = (command, args, options) => {
    const result = exec(command, args, options);
    if (!fired && command === "git") {
      const op = args[2];
      if (phase === "after-worktree" && op === "worktree" && args[3] === "add" && args.includes(f.reviewPath)) fail();
      if (phase === "after-detach" && path.resolve(args[1]) === path.resolve(f.reviewPath) && op === "switch" && args[3] === "--detach") fail();
      if (phase === "after-ref" && op === "update-ref" && args[3] === `refs/heads/${reviewBranch}`) fail();
      if (phase === "after-checkout" && path.resolve(args[1]) === path.resolve(f.reviewPath) && op === "switch" && args[3] === reviewBranch) fail();
    }
    return result;
  };
  syncBuiltinESMExports();
  try { assert.throws(() => prepareDelivery(f.options), /injected preparation interruption/); }
  finally { fs.renameSync = rename; childProcess.execFileSync = exec; syncBuiltinESMExports(); }
  assert.equal(fired, true, `missing injection point ${phase}`);
}

export { reviewBranch, git, put, commit, approve, fixture, interrupt };
