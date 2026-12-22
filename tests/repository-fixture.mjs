import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after } from "node:test";

// One private template per test process and repository shape. Copy before
// preparing a review so even the refs, index, locks and receipts are private.
export function repositoryFactory(initialize) {
  const templates = new Map();
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "hehehe-seeds-"));
  after(() => fs.rmSync(directory, { recursive: true, force: true }));

  return (destination, options) => {
    const key = JSON.stringify(options);
    if (!templates.has(key)) {
      const root = path.join(directory, String(templates.size));
      fs.mkdirSync(root);
      const commits = initialize(root, options);
      templates.set(key, { root, commits });
    }
    const { root, commits } = templates.get(key);
    fs.cpSync(root, destination, { recursive: true, force: false, errorOnExist: true });
    return { ...commits };
  };
}
