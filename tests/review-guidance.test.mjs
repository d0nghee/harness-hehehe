import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, rmSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

for (const prefix of ["", "hehehe-"]) {
  test(`review guidance is scoped, mandatory and read-only (prefix '${prefix}')`, t => {
    const root = mkdtempSync(join(tmpdir(), "review-guidance-"));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const project = join(root, "project");
    mkdirSync(project);
    const scripts = join(root, prefix + "architecture-metrics", "scripts");
    mkdirSync(scripts, { recursive: true });
    const cli = join(scripts, "project-profile.mjs");
    copyFileSync(new URL("../plugins/hehehe/skills/architecture-metrics/scripts/project-profile.mjs", import.meta.url), cli);
    const run = (...args) => spawnSync(process.execPath, [cli, "--project", project, "--json", "--review", ...args], { encoding: "utf8" });
    for (const area of ["backend", "frontend"]) {
      const dir = join(root, prefix + area + "-architecture");
      mkdirSync(dir);
      const file = join(dir, "SKILL.md");
      writeFileSync(file, "");
      assert.equal(run(area).status, 2);
      writeFileSync(file, area);
      const result = run(area);
      assert.equal(result.status, 0, result.stderr);
      assert.deepEqual(JSON.parse(result.stdout).guidance, [{
        skill: prefix + area + "-architecture", content: area,
        sha256: createHash("sha256").update(area).digest("hex"),
      }]);
      if (area === "backend") assert.equal(run("both").status, 2);
    }
    assert.equal(JSON.parse(run("both").stdout).guidance.length, 2);
    for (const args of [["unknown"], ["backend", "--write"], ["both", "--review", "backend"]]) {
      assert.equal(run(...args).status, 2);
    }
    assert.deepEqual(readdirSync(project), []);
  });
}
