import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

type LintMessage = {
  ruleId: string | null;
  severity: number;
  message: string;
  line: number;
};

type LintFile = {
  filePath: string;
  messages: LintMessage[];
};

export function stripUnusedImports(source: string, names: readonly string[]): string {
  if (names.length === 0) return source;
  const unused = new Set(names);
  const lines = source.split("\n");
  const out: string[] = [];
  let index = 0;
  while (index < lines.length) {
    if (!/^\s*import\b/.test(lines[index])) {
      out.push(lines[index]);
      index += 1;
      continue;
    }
    let end = index;
    let block = lines[index];
    while (!/;\s*$/.test(block.trimEnd()) && end + 1 < lines.length) {
      end += 1;
      block += `\n${lines[end]}`;
    }
    const rewritten = rewriteImport(block, unused);
    if (rewritten !== null) out.push(rewritten);
    index = end + 1;
  }
  return out.join("\n");
}

export function unusedImportNames(
  source: string,
  messages: readonly { ruleId: string | null; message: string; line: number }[],
): string[] {
  const lines = source.split("\n");
  const names: string[] = [];
  for (const message of messages) {
    if (!message.ruleId?.endsWith("no-unused-vars")) continue;
    const match = message.message.match(/^'([^']+)' is defined but never used/);
    if (!match) continue;
    if (!statementIsImport(lines, message.line)) continue;
    names.push(match[1]);
  }
  return names;
}

export function formatAndLint(files: string[]): void {
  if (files.length === 0) return;
  const prettier = path.join(repoRoot, "node_modules/.bin/prettier");
  const eslint = path.join(repoRoot, "node_modules/.bin/eslint");
  execFileSync(prettier, ["--write", "--", ...files], { cwd: repoRoot, stdio: "inherit" });

  const fixed = runEslint(eslint, ["--fix", "--format", "json", "--", ...files]);
  const edits = new Map<string, string[]>();
  for (const file of fixed) {
    let source: string;
    try {
      source = readFileSync(file.filePath, "utf8");
    } catch {
      continue;
    }
    const names = unusedImportNames(source, file.messages);
    if (names.length > 0) edits.set(path.relative(repoRoot, file.filePath), names);
  }

  if (edits.size > 0) {
    for (const [file, names] of edits) {
      const abs = path.join(repoRoot, file);
      const source = readFileSync(abs, "utf8");
      const next = stripUnusedImports(source, names);
      if (next !== source) writeFileSync(abs, next);
    }
    execFileSync(prettier, ["--write", "--", ...files], { cwd: repoRoot, stdio: "inherit" });
  }

  const report = edits.size > 0 ? runEslint(eslint, ["--format", "json", "--", ...files]) : fixed;
  const errors = lintErrors(report);
  if (errors.length > 0) {
    throw new Error(`ESLint still reports problems:\n${errors.join("\n")}`);
  }
  console.log(`Prettier and ESLint passed: ${files.join(", ")}`);
}

function statementIsImport(lines: string[], line: number): boolean {
  let start = Math.min(Math.max(line, 1), lines.length) - 1;
  while (start > 0) {
    const previous = lines[start - 1].trim();
    if (previous === "" || previous.startsWith("//") || /;\s*$/.test(previous)) break;
    start -= 1;
  }
  return /^\s*import\b/.test(lines[start] ?? "");
}

function rewriteImport(statement: string, unused: Set<string>): string | null {
  const match = statement.match(/^(\s*import\s+(?:type\s+)?)([\s\S]*?)(\s+from\s+[\s\S]*)$/);
  if (!match) return statement;
  const [, prefix, clause, fromPart] = match;
  const rewritten = rewriteClause(clause.trim(), unused);
  if (rewritten === null) return statement;
  if (rewritten === "") return null;
  return `${prefix}${rewritten}${fromPart.startsWith(" ") ? fromPart : ` ${fromPart}`}`;
}

function rewriteClause(clause: string, unused: Set<string>): string | null {
  const namespace = clause.match(/^\*\s+as\s+(\w+)$/);
  if (namespace) return unused.has(namespace[1]) ? "" : null;

  if (/^\w+$/.test(clause)) return unused.has(clause) ? "" : null;

  let defaultName = "";
  let rest = clause;
  const withDefault = clause.match(/^(\w+)\s*,\s*([\s\S]*)$/);
  if (withDefault) {
    defaultName = withDefault[1];
    rest = withDefault[2].trim();
  }

  const braces = rest.match(/^\{([\s\S]*)\}$/);
  if (!braces) return null;

  const specifiers = braces[1]
    .split(",")
    .map((specifier) => specifier.trim())
    .filter(Boolean);
  const kept = specifiers.filter((specifier) => {
    const local = specifier.match(/^(?:type\s+)?(?:\w+\s+as\s+)?(\w+)$/);
    return Boolean(local) && !unused.has(local?.[1] ?? "");
  });
  const keepDefault = defaultName !== "" && !unused.has(defaultName);
  if (kept.length === specifiers.length && (defaultName === "" || keepDefault)) return null;

  const named = kept.length > 0 ? `{ ${kept.join(", ")} }` : "";
  if (keepDefault && named) return `${defaultName}, ${named}`;
  if (keepDefault) return defaultName;
  return named;
}

function runEslint(bin: string, args: string[]): LintFile[] {
  let stdout = "";
  let stderr = "";
  try {
    stdout = execFileSync(bin, args, {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    const failed = error as { stdout?: string | Buffer; stderr?: string | Buffer };
    stdout = String(failed.stdout ?? "");
    stderr = String(failed.stderr ?? "");
  }
  try {
    return JSON.parse(stdout) as LintFile[];
  } catch {
    throw new Error(stderr.trim() || stdout.trim() || "ESLint failed.");
  }
}

function lintErrors(report: LintFile[]): string[] {
  const errors: string[] = [];
  for (const file of report) {
    for (const message of file.messages) {
      if (message.severity !== 2) continue;
      errors.push(`${path.relative(repoRoot, file.filePath)}:${message.line} ${message.message}`);
    }
  }
  return errors;
}
