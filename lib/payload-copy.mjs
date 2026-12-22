import fs from "node:fs";
import path from "node:path";

// Some Windows directory streams expose virtual entries absent from a normal
// listing. Never suppress a listed payload error or a failure on the root.
export function includePayloadEntry(source, entry) {
  if (entry === source) return true;
  try {
    fs.lstatSync(entry);
    return true;
  } catch (error) {
    if (error.code !== "ENOTSUP") throw error;
    const names = fs.readdirSync(path.dirname(entry));
    if (names.includes(path.basename(entry))) throw error;
    return false;
  }
}

export function payloadCopyOptions(source) {
  const options = { recursive: true, force: false, errorOnExist: true };
  if (process.platform === "win32") options.filter = entry => includePayloadEntry(source, entry);
  return options;
}
