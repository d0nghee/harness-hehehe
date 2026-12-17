import { existsSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Node 20 lacks import.meta.main. Compare physical paths on both sides so
// directory aliases, linked scripts and --preserve-symlinks-main agree.
export function isCliEntry(meta) {
  if (typeof meta.main === "boolean") return meta.main;
  const entry = process.argv[1];
  return Boolean(entry && existsSync(entry)
    && realpathSync(entry) === realpathSync(fileURLToPath(meta.url)));
}
