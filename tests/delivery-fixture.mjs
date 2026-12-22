import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { prepareDelivery } from "../plugins/hehehe/skills/resume/scripts/delivery.mjs";
import { repositoryFactory } from "./repository-fixture.mjs";

const policy = { schema_version: 1, max_age_seconds: 3600,
  checks: [{ id: "contract", command: ["$node", "-e", 'if(require("fs").existsSync("broken.txt")) process.exit(1)'], kind: "exit", timeout_ms: 5000 }],
  always_required: ["contract"], change_rules: [], protected_paths: ["tests/**", "package.json"] };
const approvalNames = ["HEHEHE_VERIFICATION_BASE", "HEHEHE_VERIFICATION_APPROVED_HEAD", "HEHEHE_DELIVERY_APPROVED_HEAD",
  "HEHEHE_DELIVERY_APPROVED_TARGET", "HEHEHE_DELIVERY_APPROVAL_ID", "HEHEHE_DELIVERY_BOOTSTRAP_APPROVED"];

function git(root, ...args) {
  return execFileSync("git", ["-C", root, ...args], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function commit(root, file, contents, message = "fixture change") {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  fs.writeFileSync(path.join(root, file), contents);
  git(root, "add", file);
  git(root, "commit", "-m", message);
  return git(root, "rev-parse", "HEAD");
}

const makeRepo = repositoryFactory((root, bootstrap) => {
  git(root, "init", "-b", "main");
  fs.appendFileSync(path.join(root, ".git/config"), "\n[user]\n\tname = Delivery Test\n\temail = delivery@example.test\n[core]\n\tautocrlf = false\n", "utf8");
  commit(root, "base.txt", "base\n");
  if (!bootstrap) commit(root, ".hehehe/verification-policy.json", JSON.stringify(policy), "reviewed verification baseline");
  const base = git(root, "rev-parse", "HEAD");
  git(root, "switch", "-c", "task/feature");
  if (bootstrap) commit(root, ".hehehe/verification-policy.json", JSON.stringify(policy), "proposed initial baseline");
  const candidate = commit(root, "feature.txt", "feature\n");
  return { base, candidate };
});

function fixture(t, bootstrap = false) {
  const saved = Object.fromEntries(approvalNames.map((name) => [name, process.env[name]]));
  const container = fs.mkdtempSync(path.join(os.tmpdir(), "hehehe-delivery-test-"));
  t.after(() => {
    approvalNames.forEach((name) => {
      if (saved[name] === undefined) delete process.env[name]; else process.env[name] = saved[name];
    });
    fs.rmSync(container, { recursive: true, force: true });
  });
  approvalNames.forEach((name) => delete process.env[name]);
  const root = path.join(container, "repo");
  const reviewPath = path.join(container, "review");
  const { base, candidate } = makeRepo(root, bootstrap);
  if (!bootstrap) process.env.HEHEHE_VERIFICATION_BASE = base;
  const prepare = (overrides = {}) => prepareDelivery({ project: root, target: "main", reviewPath,
    sources: ["task/feature"], bootstrapReview: bootstrap, ...overrides });
  return { root, base, candidate, reviewPath, prepare };
}

function approve(state) {
  process.env.HEHEHE_DELIVERY_APPROVED_HEAD = state.candidate;
  process.env.HEHEHE_DELIVERY_APPROVED_TARGET = state.target_base;
  process.env.HEHEHE_DELIVERY_APPROVAL_ID = state.request_id;
}

export { policy, approvalNames, git, commit, fixture, approve };
