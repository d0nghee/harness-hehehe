import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

const skills = path.resolve(import.meta.dirname, "../plugins/hehehe/skills");
const entries = [
  "architecture-metrics/scripts/project-profile.mjs",
  "resume/scripts/worktree-isolation.mjs",
  "resume/scripts/delivery.mjs",
  "resume/scripts/verification-baseline.mjs",
  "experience-memory/scripts/memory.mjs",
  "maintain-codebase/scripts/maintenance-audit.mjs",
  "repository-knowledge/scripts/knowledge-system.mjs",
];

function fixture(t) {
  const project = mkdtempSync(path.join(tmpdir(), "hehehe-cli-"));
  t.after(() => rmSync(project, { recursive: true, force: true }));
  const alias = path.join(project, "linked skills");
  symlinkSync(skills, alias, "junction");
  return { project, alias };
}

function run(dir, script, ...args) {
  const result = spawnSync(process.execPath, [path.join(dir, script), ...args], { encoding: "utf8" });
  assert.ifError(result.error);
  return result;
}

for (const script of entries) {
  test(`linked CLI rejects invalid arguments like direct CLI: ${script}`, t => {
    const { alias } = fixture(t);
    const direct = run(skills, script, "--invalid-option");
    const linked = run(alias, script, "--invalid-option");
    assert.ok(direct.status > 0 && direct.stderr.trim(), direct.stdout);
    assert.equal(linked.status, direct.status);
    assert.equal(linked.stderr, direct.stderr);
  });
}

test("linked CLI produces a real profile and workspace status", t => {
  const { project, alias } = fixture(t);
  assert.equal(spawnSync("git", ["init", "-q", project]).status, 0);
  assert.equal(spawnSync("git", ["-C", project, "-c", "user.name=Test", "-c", "user.email=test@example.org", "commit", "--no-gpg-sign", "--allow-empty", "-qm", "init"]).status, 0);
  const profile = run(alias, entries[0], "--project", project, "--write", "--json");
  assert.equal(profile.status, 0, profile.stderr);
  const saved = JSON.parse(readFileSync(path.join(project, ".hehehe/architecture-profile.json")));
  assert.ok(saved.selected_profile);
  assert.deepEqual(JSON.parse(profile.stdout), saved);
  const status = run(alias, entries[1], "status", "--project", project, "--json");
  assert.equal(status.status, 0, status.stderr);
  assert.ok(JSON.parse(status.stdout).worktrees.length);
});

const repo = path.resolve(skills, "../../..");

function invoke(cwd, args) {
  const result = spawnSync(process.execPath, args, { cwd, encoding: "utf8", env: { ...process.env, GITHUB_OUTPUT: "" } });
  assert.ifError(result.error);
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

for (const [name, expected] of [["release", 2], ["repository-protection", 2], ["publish-status", 1]]) {
  test(`${name} reports the same failure through a linked repository and a linked file`, t => {
    const { project } = fixture(t);
    const linked = path.join(project, "checkout link");
    symlinkSync(repo, linked, "junction");
    const direct = path.join(repo, "scripts", name + ".mjs");
    const args = ["--invalid-option"];
    // Empty cwd has no package.json: publish-status must fail before any registry lookup.
    const failure = invoke(project, [direct, ...args]);
    assert.equal(failure.status, expected);
    assert.ok(failure.stderr.trim());
    assert.deepEqual(invoke(project, [path.join(linked, "scripts", name + ".mjs"), ...args]), failure);
    if (process.platform !== "win32") {
      const file = path.join(project, name + ".mjs");
      symlinkSync(direct, file);
      assert.deepEqual(invoke(project, [file, ...args]), failure);
    }
  });
}

test("management modules stay inert on import", t => {
  const { project } = fixture(t);
  const code = ["release", "repository-protection", "publish-status"]
    .map(name => 'import ' + JSON.stringify(new URL("../scripts/" + name + ".mjs", import.meta.url).href))
    .join("; ");
  assert.deepEqual(invoke(project, ["--input-type=module", "-e", code]),
    { status: 0, stdout: "", stderr: "" });
});

test("linked management commands produce real output without contacting external services", t => {
  const { project } = fixture(t);
  const link = path.join(project, "checkout");
  symlinkSync(repo, link, "junction");
  const script = name => path.join(link, "scripts", name + ".mjs");
  const help = invoke(project, [script("release"), "--help"]);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /Usage: node scripts\/release/);
  const protection = invoke(project, [script("repository-protection"), "plan"]);
  assert.equal(protection.status, 0);
  assert.ok(JSON.parse(protection.stdout).required_status_checks.strict);
  writeFileSync(path.join(project, "package.json"), JSON.stringify({name:"sample",version:"1.0.0"}));
  const stub = "data:text/javascript," + encodeURIComponent("globalThis.fetch = async () => ({status:404})");
  const publish = invoke(project, ["--import", stub, script("publish-status")]);
  assert.equal(publish.status, 0, publish.stderr);
  assert.match(publish.stdout, /sample@1\.0\.0: ready to publish/);
});

test("read-only architecture review returns a profile without writing a report", t => {
  const { project, alias } = fixture(t);
  const result = run(alias, entries[0], "--project", project, "--json");
  assert.equal(result.status, 0, result.stderr);
  assert.ok(JSON.parse(result.stdout).selected_profile);
  assert.equal(existsSync(path.join(project, ".hehehe")), false);
});

test("release pins the same physical project for every phase and still rejects subdirectories", async t => {
  const { parseReleaseArguments } = await import("../scripts/release.mjs");
  const { project } = fixture(t);
  const link = path.join(project, "linked repo");
  symlinkSync(repo, link, "junction");
  for (const phase of ["plan", "prepare", "verify", "publish", "status"]) {
    const args = [phase, "--project", link];
    if (["verify", "publish"].includes(phase)) args.push("--request", "release-" + "a".repeat(24));
    assert.equal(parseReleaseArguments(args).project, repo);
  }
  const cli = path.join(link, "scripts/release.mjs");
  const wrong = invoke(project, [cli, "plan", "--project", path.join(link, "scripts"), "--json"]);
  assert.equal(wrong.status, 2);
  assert.match(JSON.parse(wrong.stdout).message, /requires the repository root/);
});
