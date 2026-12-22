import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { includePayloadEntry, payloadCopyOptions } from "../lib/payload-copy.mjs";

const root = path.resolve(import.meta.dirname, "../plugins/hehehe");

test("only an unlisted child with ENOTSUP can be omitted from a payload copy", t => {
  const missing = path.join(root, "unlisted.docx");
  const listed = path.join(root, "skill-catalog.json");
  const error = Object.assign(new Error("unsupported"), { code: "ENOTSUP" });
  t.mock.method(fs, "lstatSync", () => { throw error; });
  assert.equal(includePayloadEntry(root, missing), false);
  assert.throws(() => includePayloadEntry(root, listed), error);
  assert.equal(includePayloadEntry(root, root), true);
  for (const code of ["ENOENT", "EACCES", "EIO"]) {
    error.code = code;
    assert.throws(() => includePayloadEntry(root, missing), error);
  }
});

test("both copy APIs preserve every real payload file including ordinary documents", async t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bundle-"));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const source = path.join(tmp, "source");
  fs.mkdirSync(source);
  fs.writeFileSync(path.join(source, "ordinary.docx"), "");
  const files = dir => fs.readdirSync(dir, { recursive: true }).sort();
  for (const [index, src] of [root, source].entries()) {
    const first = path.join(tmp, "sync-" + index);
    const second = path.join(tmp, "async-" + index);
    fs.cpSync(src, first, payloadCopyOptions(src));
    await fs.promises.cp(src, second, payloadCopyOptions(src));
    assert.deepEqual(files(first), files(src));
    assert.deepEqual(files(second), files(src));
  }
});

test("copying a payload never overwrites an existing file", async t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bundle-conflict-"));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const source = path.join(tmp, "source");
  const target = path.join(tmp, "target");
  fs.writeFileSync(source, "new");
  fs.writeFileSync(target, "existing");
  await assert.rejects(fs.promises.cp(source, target, payloadCopyOptions(source)), { code: "ERR_FS_CP_EEXIST" });
  assert.equal(fs.readFileSync(target, "utf8"), "existing");
});
