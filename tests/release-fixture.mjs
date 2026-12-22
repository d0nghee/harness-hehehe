import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { repositoryFactory } from "./repository-fixture.mjs";

const envNames = ["HEHEHE_VERIFICATION_BASE", "HEHEHE_VERIFICATION_APPROVED_HEAD", "HEHEHE_RELEASE_APPROVED_HEAD",
  "HEHEHE_RELEASE_APPROVED_VERSION", "HEHEHE_RELEASE_APPROVAL_ID", "HEHEHE_RELEASE_APPROVED_INTEGRITY"];
function git(root, ...args) {
  return execFileSync("git", ["-C", root, ...args], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }).trim();
}
function put(root, file, contents) {
  const target = path.join(root, file); fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, contents);
}
function commit(root, message) { git(root, "add", "."); git(root, "commit", "-m", message); return git(root, "rev-parse", "HEAD"); }
const policy = { schema_version: 1, package_name: "fixture-release", repository: "fixture/release", target_branch: "main",
  registry: "https://registry.npmjs.org", dist_tag: "latest", tag_prefix: "v", changelog: "CHANGELOG.md" };
function packageVersion(root, version) {
  put(root, "package.json", JSON.stringify({ name: policy.package_name, version,
    files: ["index.js", "plugins/", "CHANGELOG.md"], bin: { "fixture-release": "index.js" },
    scripts: { prepack: 'node -e "require(\'fs\').writeFileSync(\'not-approved.txt\',\'side effect\')"' } }));
  put(root, "plugins/hehehe/.codex-plugin/plugin.json", JSON.stringify({ name: "hehehe", version }));
}
const makeRepo = repositoryFactory((root, { adopt, bump, broken }) => {
  git(root, "init", "-b", "main"); git(root, "config", "user.name", "Release Fixture"); git(root, "config", "user.email", "release@example.test");
  git(root, "config", "core.autocrlf", "false"); git(root, "config", "gc.auto", "0"); git(root, "config", "maintenance.auto", "false");
  const verification = { schema_version: 1, max_age_seconds: 3600, always_required: ["contract"], change_rules: [], protected_paths: ["tests/**"],
    checks: [{ id: "contract", command: ["$node", "-e", 'if(require("fs").readFileSync("index.js","utf8").includes("broken"))process.exit(7)'], kind: "exit", timeout_ms: 5000 }] };
  put(root, ".hehehe/verification-policy.json", JSON.stringify(verification));
  if (adopt) put(root, ".hehehe/release-policy.json", JSON.stringify(policy));
  packageVersion(root, "1.0.0"); put(root, "index.js", "#!/usr/bin/env node\nconsole.log('initial');\n");
  put(root, "CHANGELOG.md", "# Changes\n\n## [1.0.0]\n\n- Initial release.\n");
  const base = commit(root, "reviewed baseline"); git(root, "tag", "v1.0.0");
  if (!adopt) put(root, ".hehehe/release-policy.json", JSON.stringify(policy));
  if (bump) packageVersion(root, "1.0.1");
  put(root, "index.js", `#!/usr/bin/env node\nconsole.log('${broken ? "broken" : "changed"}');\n`);
  put(root, "CHANGELOG.md", `# Changes\n\n## [${bump ? "1.0.1" : "1.0.0"}]\n\n- Explicit reviewed changes.\n`);
  const head = commit(root, "candidate");
  return { base, head };
});

function fixture(t, { adopt = true, bump = true, broken = false } = {}) {
  const saved = Object.fromEntries(envNames.map((name) => [name, process.env[name]]));
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "hehehe-release-core-"));
  t.after(() => {
    envNames.forEach((name) => { if (saved[name] === undefined) delete process.env[name]; else process.env[name] = saved[name]; });
    fs.rmSync(folder, { recursive: true, force: true });
  });
  envNames.forEach((name) => delete process.env[name]);
  const root = path.join(folder, "repo");
  const { base, head } = makeRepo(root, { adopt, bump, broken });
  process.env.HEHEHE_VERIFICATION_BASE = base;
  return { root, base, head, policy };
}
function approve(record) {
  process.env.HEHEHE_RELEASE_APPROVED_HEAD = record.head;
  process.env.HEHEHE_RELEASE_APPROVED_VERSION = record.version;
  process.env.HEHEHE_RELEASE_APPROVAL_ID = record.request_id;
  process.env.HEHEHE_RELEASE_APPROVED_INTEGRITY = record.artifact.integrity;
}
function gateway(record) {
  const state = { main: record.head, npm: null, latest: "1.0.0", tag: null, github: null, calls: [], failGithub: false };
  const api = {
    remoteMain: async () => state.main,
    getNpmVersion: async () => state.npm,
    getNpmLatest: async () => state.latest,
    getTag: async () => state.tag,
    getGithubRelease: async () => state.github,
    publishNpm: async (value) => {
      state.calls.push("npm"); state.npm = { name: value.name, version: value.version,
        integrity: value.artifact.integrity, bytes: fs.readFileSync(value.artifact.path) }; state.latest = value.version;
    },
    createTag: async (value) => { state.calls.push("tag"); state.tag = { sha: value.head }; },
    createGithubRelease: async (value) => {
      state.calls.push("github"); if (state.failGithub) throw new Error("simulated GitHub outage");
      state.github = { tag: value.tag, body: value.notes.text, draft: false, prerelease: false, target_commitish: value.head };
    },
  };
  return { api, state };
}

export { git, put, commit, policy, fixture, approve, gateway };
