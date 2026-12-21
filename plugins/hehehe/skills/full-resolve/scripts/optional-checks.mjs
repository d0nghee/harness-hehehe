#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import { tap } from "node:test/reporters";
import { fileURLToPath } from "node:url";
import { activeRun, digest, local, readRecord, snapshot } from "./check-inputs.mjs";

const lifetime = 300_000;
const root = fs.realpathSync(process.cwd());

function plan(argv) {
  const [mode, ...args] = argv;
  const split = args.indexOf("--test");
  if (mode === "syntax" && split !== -1) {
    return [...plan(["syntax", ...args.slice(0, split)]), ...plan(["test", ...args.slice(split + 1)])];
  }
  if (!["syntax", "test"].includes(mode) || !args.length) {
    throw new Error("Use syntax <files...> or test <files...> for optional Node checks");
  }
  const names = [...new Set(args.map(name => {
    const portable = process.platform === "win32" ? name.replaceAll("\\", "/") : name;
    return portable.replace(/^\.\//, "");
  }))];
  for (const name of names) {
    if (!/\.[cm]?js$/.test(name) || /^\.(git|hehehe)\//i.test(name)) throw new Error("Expected local JS files");
    local(root, name);
  }
  return (mode === "syntax" ? names.map(name => [name]) : [names]).map(files => ({
    mode, files, key: digest(JSON.stringify([mode, files])),
  }));
}

// Node queues each file and its top-level tests, but reports a pass for the
// file itself only when no test registered. Count the unmatched queue entries
// in the same run, independent of titles, path escaping and nested tests.
export default async function* optionalTap(source) {
  let filesWithTests = 0;
  async function* observe() {
    for await (const event of source) {
      if (event.data.nesting === 0) {
        if (event.type === "test:enqueue") filesWithTests++;
        if (event.type === "test:pass") filesWithTests--;
      }
      yield event;
    }
  }
  yield* tap(observe());
  yield "# files-with-tests " + filesWithTests + "\n";
}

function runNode({ mode, files }) {
  const flags = mode === "syntax" ? ["--check"] : ["--test", "--test-reporter=" + import.meta.url];
  const child = spawnSync(process.execPath, [...flags, "--", ...files.map(f => local(root, f))], {
    cwd: root, windowsHide: true, timeout: 120_000, maxBuffer: 4 * 1024 * 1024, encoding: "utf8",
  });
  if (child.error || child.status !== 0) {
    process.stderr.write((child.stdout || "") + (child.stderr || ""));
    throw child.error || new Error("Node check failed: " + (child.signal || child.status));
  }
  if (child.stderr) process.stderr.write(child.stderr);
  if (mode === "syntax") return { tests: 0, reusable: !child.stderr && !child.stdout };
  const counts = {};
  for (const name of ["tests", "pass", "fail", "cancelled", "skipped", "todo", "files-with-tests"]) {
    const rows = [...child.stdout.matchAll(new RegExp("^# " + name + " ([0-9]+)\\r?$", "gm"))];
    counts[name] = rows.length === 1 ? Number(rows[0][1]) : null;
  }
  if (!counts.tests || counts.tests !== counts.pass ||
      [counts.fail, counts.cancelled, counts.skipped, counts.todo].some(n => n !== 0)) {
    process.stderr.write(child.stdout);
    throw new Error("Incomplete optional test result");
  }
  if (counts["files-with-tests"] !== files.length) {
    throw new Error("File-only TAP result. Check the test registration directly.");
  }
  const warnings = child.stdout.split(/\r?\n/).filter(line => /warning:|deprecationwarning/i.test(line));
  if (warnings.length) process.stderr.write(warnings.join("\n") + "\n");
  return { tests: counts.tests, reusable: !child.stderr && !warnings.length };
}

function readResult(file, key, mode, observed) {
  try {
    const result = readRecord(file);
    if (!key || result?.key !== key || typeof result.id !== "string" || !/^[a-f0-9-]{36}$/.test(result.id)) return null;
    // Only callers that saw this exact attempt running may join its failure.
    // A new request always retries, even when the input key still matches.
    if (result.status === "failed" && observed?.has(result.id)) return result;
    const age = Date.now() - result.time;
    if (result.status === "passed" && Number.isSafeInteger(result.time) && age >= 0 && age < lifetime
        && Number.isSafeInteger(result.tests) && (mode === "syntax" ? result.tests === 0 : result.tests > 0)) {
      return result;
    }
  } catch (error) {
    if (error.code !== "ENOENT" && !(error instanceof SyntaxError)) throw error;
  }
  return null;
}

// Serialize only identical commands. A waiter rechecks the run and inputs
// under the lock. A crash cannot turn a partial or previous pass into a hit.
async function check(job, run, folder, context) {
  const file = path.join(folder, job.key + ".json");
  const lock = file + ".lock";
  const deadline = performance.now() + 180_000;
  const owner = path.join(lock, "owner");
  const observed = new Set();
  const id = randomUUID();
  for (;;) {
    try {
      fs.mkdirSync(lock, { mode: 0o700 });
      break;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      if (performance.now() >= deadline) throw new Error("Check busy. Run the original check directly.");
      try {
        if (!fs.lstatSync(lock).isDirectory()) throw new Error("Unsafe lock");
        const { pid, id: attempt } = readRecord(owner);
        if (!Number.isSafeInteger(pid) || pid <= 0) throw new Error("Invalid lock owner");
        if (typeof attempt === "string") observed.add(attempt);
        process.kill(pid, 0);
      } catch (cause) {
        if (cause.code === "ESRCH") {
          if (!fs.existsSync(owner)) continue;
          throw new Error("Interrupted check. Run the original check directly.");
        }
        if (cause.code !== "ENOENT" && !(cause instanceof SyntaxError)) throw cause;
      }
      await wait(60);
    }
  }
  const temp = path.join(lock, "record");
  try {
    fs.writeFileSync(owner, JSON.stringify({ pid: process.pid, id }), { flag: "wx", mode: 0o600 });
    const current = () => {
      if (activeRun(root).id !== run.id) throw new Error("Run changed");
      return signature(job, context);
    };
    const key = current();
    const prior = readResult(file, key, job.mode, observed);
    if (prior?.status === "failed") {
      console.error(JSON.stringify({ optional: job.mode, files: job.files, action: "joined-failure", id: prior.id }));
      throw new Error("Concurrent optional check failed. See the original attempt for diagnostics.");
    }
    if (prior) return { ...prior, action: observed.has(prior.id) ? "joined" : "reused" };

    // Replace any prior pass before the attempt, including attempts that
    // fail or cannot be fingerprinted. Never persist arguments or logs.
    const publish = record => {
      fs.writeFileSync(temp, JSON.stringify(record), { flag: "wx", mode: 0o600 });
      fs.renameSync(temp, file);
    };
    publish({ status: "pending", id });
    let result;
    try {
      result = runNode(job);
      if (current() !== key) throw new Error("Inputs changed during optional check. Run the original check directly.");
    } catch (error) {
      if (key) publish({ status: "failed", id, key });
      console.error(JSON.stringify({ optional: job.mode, files: job.files, action: "failed", id }));
      throw error;
    }
    const pass = { key, id, status: "passed", time: Date.now(), tests: result.tests };
    if (key && result.reusable) publish(pass);
    return { ...pass, action: key && result.reusable ? "executed" : "uncached" };
  } finally {
    fs.rmSync(temp, { force: true });
    fs.rmSync(owner, { force: true });
    fs.rmdirSync(lock);
  }
}

function signature(job, context) {
  const input = snapshot(root, job.mode, job.files);
  return input && digest(JSON.stringify([context, job.key, input]));
}

async function main() {
  const jobs = plan(process.argv.slice(2));
  const run = activeRun(root);
  const dir = run.dir + "/optional-checks";
  try { fs.mkdirSync(path.join(root, dir), { mode: 0o700 }); }
  catch (error) { if (error.code !== "EEXIST") throw error; }
  const folder = local(root, dir, "directory");
  const runtime = fs.statSync(process.execPath, { bigint: true });
  const context = digest(JSON.stringify([
    run.id, process.execPath, process.version, runtime.ctimeNs.toString(),
    Object.entries(process.env).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0),
    ...["optional-checks.mjs", "check-inputs.mjs"].map(name => digest(fs.readFileSync(new URL(name, import.meta.url)))),
  ]));
  if (jobs.length > 1) {
    // Schedule syntax misses first. Keep tests last and hash their tree only at execution.
    for (const job of jobs) {
      if (job.mode === "test") continue;
      const key = signature(job, context);
      job.hit = Boolean(key && readResult(path.join(folder, job.key + ".json"), key, job.mode));
    }
    jobs.sort((a, b) => Number(a.hit ?? 2) - Number(b.hit ?? 2));
  }
  for (const job of jobs) {
    const { action, id, tests, key } = await check(job, run, folder, context);
    console.log(JSON.stringify({ optional: job.mode, files: job.files, action, id, tests, fingerprint: key?.slice(0, 16) }));
  }
}

if (process.argv[1] && fs.existsSync(process.argv[1])
    && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  main().catch(error => { console.error("optional-checks:", error.message); process.exitCode = 1; });
}
