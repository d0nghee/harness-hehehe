import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { globalPaths } from "node:module";
import { isUtf8 } from "node:buffer";

export const digest = value => createHash("sha256").update(value).digest("hex");

// All writable metadata must stay in this checkout's active run. Never follow
// links or accept drive-relative paths, alternate streams or device names.
export function local(root, name, kind = "file") {
  let current = root;
  const parts = name.split("/");
  for (const [i, part] of parts.entries()) {
    if (!part || /[\\:\x00-\x1f*?\[\]]|[. ]$/.test(part)
        || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part)) {
      throw new Error("Expected a project-relative path");
    }
    current = path.join(current, part);
    const stat = fs.lstatSync(current);
    const file = kind === "file" && i === parts.length - 1;
    if (file ? !stat.isFile() || stat.nlink !== 1 : !stat.isDirectory() || stat.isSymbolicLink()) {
      throw new Error("Unsafe optional check path");
    }
  }
  return current;
}

export function readRecord(file) {
  const stat = fs.lstatSync(file);
  if (!stat.isFile() || stat.nlink !== 1 || stat.size > 65536) throw new Error("Invalid record");
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

export function activeRun(root) {
  const pointer = readRecord(local(root, ".hehehe/current.json"));
  if (typeof pointer.active_run !== "string") throw new Error("Invalid run pointer");
  const match = /^runs\/([a-z0-9][a-z0-9-]{2,79})\/state\.json$/.exec(pointer.active_run);
  if (pointer.schema_version !== 1 || !match) throw new Error("Invalid run pointer");
  const state = readRecord(local(root, ".hehehe/" + pointer.active_run));
  if (state.schema_version !== 1 || state.status !== "active" || state.run_id !== match[1]
      || !Number.isFinite(Date.parse(state.created_at))) throw new Error("Active run required");
  return { dir: ".hehehe/runs/" + match[1], id: digest(JSON.stringify([root, match[1], state.created_at])) };
}

// Keep identity and change time as well as bytes. A rewrite followed by a
// restore can leave the same bytes and mtime while the child saw other data.
function revision(stat) {
  return [stat.dev, stat.ino, stat.mode, stat.size, stat.ctimeNs, stat.mtimeNs].join(":");
}

// Bound the cost of probing large or installed trees. Ambiguous inputs never yield a reusable key.
export function snapshot(root, mode, files) {
  const hash = createHash("sha256");
  const add = value => hash.update(JSON.stringify(value) + "\n");
  let remaining = 32 * 1024 * 1024;
  let entries = 4096;
  function walk(file) {
    if (--entries < 0) throw new Error("Input limit");
    const before = fs.lstatSync(file, { bigint: true });
    const rel = path.relative(root, file).split(path.sep).join("/");
    const stamp = revision(before);
    if (before.isDirectory() && !before.isSymbolicLink()) {
      // Updating the run pointer changes .hehehe itself between phases.
      add(["dir", rel, rel === ".hehehe" ? null : stamp]);
      const names = fs.readdirSync(file, { encoding: "buffer" });
      if (names.length > entries || !names.every(isUtf8)) throw new Error("Unbounded directory");
      for (const name of names.map(b => b.toString()).sort()) {
        if ((!rel && name === ".git") || (rel === ".hehehe" && ["current.json", "runs"].includes(name))) continue;
        walk(path.join(file, name));
      }
      if (revision(fs.lstatSync(file, { bigint: true })) !== stamp) throw new Error("Directory changed");
      return;
    }
    if (!before.isFile() || before.nlink !== 1n || before.size > remaining) throw new Error("Unsupported input");
    remaining -= Number(before.size);
    const content = fs.readFileSync(file);
    const after = fs.lstatSync(file, { bigint: true });
    if (stamp !== revision(after) || BigInt(content.length) !== before.size) {
      throw new Error("Input changed");
    }
    add([rel, stamp, digest(content)]);
  }
  try {
    // Preloads, loaders and coverage can introduce external inputs or writes.
    if (process.env.NODE_OPTIONS || process.env.NODE_V8_COVERAGE || process.execArgv.length) return null;
    // Node also searches beyond the checkout when there is no local package.
    if (mode === "test" && (process.env.NODE_PATH ||
        globalPaths.some(dir => fs.lstatSync(dir, { throwIfNoEntry: false })))) return null;
    for (let dir = path.dirname(root); ; dir = path.dirname(dir)) {
      if (mode === "test" && fs.lstatSync(path.join(dir, "node_modules"), { throwIfNoEntry: false })) return null;
      const parent = path.join(dir, "package.json");
      if (fs.lstatSync(parent, { throwIfNoEntry: false })) {
        walk(parent);
      }
      if (path.dirname(dir) === dir) break;
    }
    if (mode === "test") {
      walk(root);
    } else {
      const file = local(root, files[0]);
      walk(file);
      // Node's JS module classification depends on enclosing package scopes.
      for (let dir = path.dirname(file); ; dir = path.dirname(dir)) {
        const manifest = path.join(dir, "package.json");
        if (fs.lstatSync(manifest, { throwIfNoEntry: false })) walk(manifest);
        if (dir === root) break;
      }
    }
    return hash.digest("hex");
  } catch {
    return null;
  }
}
