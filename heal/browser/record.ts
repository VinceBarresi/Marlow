import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { failureFileName, type BrowserFailure } from "./report.ts";

export function failuresDir(root = process.cwd()): string {
  return path.join(root, "heal/failures");
}

export function writeFailure(failure: BrowserFailure, root = process.cwd()): string {
  const dir = failuresDir(root);
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, failureFileName(failure));
  writeFileSync(file, `${JSON.stringify(failure, null, 2)}\n`);
  return file;
}
