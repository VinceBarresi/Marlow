import { execFileSync } from "node:child_process";
import { mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Agent } from "@cursor/sdk";
import { formatAndLint } from "./lint.ts";
import { diagnosisPrompt, type BrowserFailure } from "./report.ts";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const failuresDir = path.join(repoRoot, "heal/failures");
const attemptsDir = path.join(repoRoot, "heal/attempts");

type Porcelain = Map<string, string>;

function git(args: string[]): string {
  return execFileSync("git", args, { cwd: repoRoot, encoding: "utf8" });
}

function porcelain(): Porcelain {
  const out = git(["status", "--porcelain"]);
  const files = new Map<string, string>();
  for (const line of out.split("\n")) {
    if (line.length < 4) continue;
    files.set(line.slice(3), line.slice(0, 2));
  }
  return files;
}

function allowed(file: string): boolean {
  return file.startsWith("cypress/") || file.startsWith("playwright/");
}

function hostPath(stored: string | undefined): string | undefined {
  if (!stored) return undefined;
  if (stored.startsWith("/work/")) return path.join(repoRoot, stored.slice("/work/".length));
  if (path.isAbsolute(stored)) return stored;
  return path.join(repoRoot, stored);
}

async function readFailures(): Promise<{ file: string; failure: BrowserFailure }[]> {
  let names: string[];
  try {
    names = await readdir(failuresDir);
  } catch {
    return [];
  }
  const found: { file: string; failure: BrowserFailure }[] = [];
  for (const name of names) {
    if (!name.endsWith(".json")) continue;
    const file = path.join(failuresDir, name);
    const failure = JSON.parse(await readFile(file, "utf8")) as BrowserFailure;
    found.push({ file, failure });
  }
  return found;
}

async function screenshotImage(
  stored: string | undefined,
): Promise<{ data: string; mimeType: "image/png" } | undefined> {
  const file = hostPath(stored);
  if (!file) return undefined;
  try {
    const bytes = await readFile(file);
    if (bytes.byteLength > 1_500_000) return undefined;
    return { data: bytes.toString("base64"), mimeType: "image/png" };
  } catch {
    return undefined;
  }
}

function ensureShop(): void {
  try {
    execFileSync("curl", ["-sf", "--max-time", "2", "http://127.0.0.1:4000/api/health"], {
      stdio: "ignore",
    });
    execFileSync("curl", ["-sf", "--max-time", "2", "-o", "/dev/null", "http://127.0.0.1:5173/"], {
      stdio: "ignore",
    });
  } catch {
    execFileSync("bash", ["scripts/e2e-up.sh"], { cwd: repoRoot, stdio: "inherit" });
  }
}

function rerun(failures: BrowserFailure[]): void {
  ensureShop();
  const cypressApi = new Set<string>();
  const cypressE2e = new Set<string>();
  const playwright = new Map<string, Set<string>>();

  for (const failure of failures) {
    if (!failure.file) continue;
    if (failure.framework === "cypress") {
      if (failure.file.includes("/tests/api/")) cypressApi.add(failure.file);
      else cypressE2e.add(failure.file);
      continue;
    }
    const project = failure.project || (failure.file.includes("/api/") ? "api" : "chromium");
    const specs = playwright.get(project) ?? new Set<string>();
    specs.add(failure.file);
    playwright.set(project, specs);
  }

  const runCypress = (service: "cypress-api" | "cypress-e2e", specs: Set<string>) => {
    if (specs.size === 0) return;
    execFileSync(
      "docker",
      [
        "compose",
        "-f",
        "docker-compose.cypress.yml",
        "run",
        "--rm",
        "--no-deps",
        service,
        "run",
        "--spec",
        [...specs].join(","),
      ],
      { cwd: repoRoot, stdio: "inherit" },
    );
  };

  runCypress("cypress-api", cypressApi);
  runCypress("cypress-e2e", cypressE2e);

  for (const [project, specs] of playwright) {
    execFileSync(
      "docker",
      [
        "compose",
        "-f",
        "docker-compose.playwright.yml",
        "run",
        "--rm",
        "--no-deps",
        "-e",
        "CI=",
        "-e",
        "PLAYWRIGHT_DOCKER=",
        "playwright-1",
        "npx",
        "playwright",
        "test",
        ...specs,
        `--project=${project}`,
      ],
      { cwd: repoRoot, stdio: "inherit" },
    );
  }
}

function openPullRequest(files: string[], summary: string): void {
  const sha = (process.env.HEAL_HEAD_SHA ?? git(["rev-parse", "HEAD"])).trim().slice(0, 7);
  const runId = process.env.GITHUB_RUN_ID ?? "local";
  const branch = `heal/browser-${sha}-${runId}`;
  const base = process.env.HEAL_BASE_BRANCH ?? "main";
  git(["checkout", "-b", branch]);
  git(["add", "--", ...files]);
  git(["commit", "-m", "Apply the browser self-heal fix after the patched specs passed."]);
  git(["push", "-u", "origin", branch]);
  const body = `## Summary\nThe browser self-heal loop edited the failing Cypress or Playwright specs, reran those specs, and they passed.\n\n## Files\n${files.map((file) => `- \`${file}\``).join("\n")}\n\n## Agent\n${summary.slice(0, 4000)}\n`;
  execFileSync(
    "gh",
    [
      "pr",
      "create",
      "--base",
      base,
      "--head",
      branch,
      "--title",
      "Heal failing Cypress and Playwright tests",
      "--body",
      body,
    ],
    { cwd: repoRoot, stdio: "inherit" },
  );
}

async function main(): Promise<void> {
  const found = await readFailures();
  if (found.length === 0) {
    console.log("No browser failures to heal.");
    if (process.env.MARLOW_HEAL_PR === "1") process.exitCode = 1;
    return;
  }
  if (!process.env.CURSOR_API_KEY) {
    console.error("CURSOR_API_KEY is not set. Browser self-heal did not edit the suite.");
    process.exitCode = 1;
    return;
  }

  const before = porcelain();
  await renameIntoAttempts(found);

  let previous = "";
  try {
    previous = await readFile(path.join(attemptsDir, "last-fix.md"), "utf8");
  } catch {
    previous = "";
  }
  const rules = await readFile(path.join(repoRoot, ".cursor/rules/browser-self-heal.mdc"), "utf8");
  const failures = found.slice(0, 8).map((item) => item.failure);
  const images = (
    await Promise.all(failures.map((failure) => screenshotImage(failure.screenshotPath)))
  ).filter((image): image is { data: string; mimeType: "image/png" } => Boolean(image));

  const agent = await Agent.create({
    apiKey: process.env.CURSOR_API_KEY,
    model: { id: process.env.MARLOW_HEAL_MODEL ?? "composer-2.5" },
    name: "marlow-browser-heal",
    mode: "agent",
    tools: ["read", "edit", "grep", "glob", "ls"],
    local: { cwd: repoRoot, settingSources: ["project"] },
  });

  let summary = "";
  try {
    const run = await agent.send({
      text: diagnosisPrompt(failures, rules, previous),
      images: images.length > 0 ? images.slice(0, 4) : undefined,
    });
    const result = await run.wait();
    summary =
      result.status === "finished" && result.result
        ? result.result
        : `Apply did not finish (${result.status}). ${result.error?.message ?? ""}`.trim();
  } finally {
    await agent[Symbol.asyncDispose]();
  }

  await writeFile(path.join(attemptsDir, "last-fix.md"), `# Browser self-heal\n\n${summary}\n`);
  console.log(summary);

  const edited = revertDisallowed(before);
  if (edited.length === 0) {
    console.error("The agent did not edit a Cypress or Playwright test. No pull request opened.");
    process.exitCode = 1;
    return;
  }

  try {
    formatAndLint(edited);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    console.error("Prettier or ESLint rejected the patched specs. No pull request opened.");
    process.exitCode = 1;
    return;
  }

  try {
    rerun(failures);
  } catch {
    console.error("The patched specs failed again. No pull request opened.");
    process.exitCode = 1;
    return;
  }

  const again = await readFailures();
  if (again.length > 0) {
    console.error("The rerun still recorded failures. No pull request opened.");
    process.exitCode = 1;
    return;
  }

  console.log(`Patched specs passed: ${edited.join(", ")}`);
  if (process.env.MARLOW_HEAL_PR !== "1") {
    console.log("MARLOW_HEAL_PR is not 1, so the edits stay in the working tree.");
    return;
  }
  openPullRequest(edited, summary);
}

async function renameIntoAttempts(
  found: { file: string; failure: BrowserFailure }[],
): Promise<void> {
  await mkdir(attemptsDir, { recursive: true });
  for (const item of found) {
    await rename(item.file, path.join(attemptsDir, path.basename(item.file))).catch(async () => {
      await rm(item.file, { force: true });
    });
  }
}

function revertDisallowed(before: Porcelain): string[] {
  const after = porcelain();
  const edited: string[] = [];
  for (const [file, status] of after) {
    if (before.has(file)) continue;
    if (file.startsWith("heal/")) continue;
    if (!allowed(file) || status.includes("D")) {
      if (status.includes("?")) {
        execFileSync("rm", ["-f", file], { cwd: repoRoot });
      } else {
        git(["checkout", "--", file]);
      }
      continue;
    }
    edited.push(file);
  }
  return edited;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
