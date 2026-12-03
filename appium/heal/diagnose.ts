import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Agent } from "@cursor/sdk";
import { getMitm } from "../helpers/mitm.js";
import { repoRoot } from "../wdio.shared.js";
import {
  accessibilityIds,
  diagnosisPrompt,
  formatApiLog,
  proposalSlug,
  type FailureReport,
} from "./report.js";

const proposalsDir = path.join(repoRoot, "appium/heal/proposals");

type FailedTest = {
  title?: string;
  parent?: string;
  file?: string;
};

function errorText(error: unknown): { message: string; stack: string } {
  if (error instanceof Error) {
    return { message: error.message, stack: error.stack ?? error.message };
  }
  const message = typeof error === "string" ? error : String(error);
  return { message, stack: message };
}

async function platform(): Promise<FailureReport["platform"]> {
  try {
    if (driver.isIOS) return "ios";
    if (driver.isAndroid) return "android";
  } catch {
    /* session may already be gone */
  }
  return "unknown";
}

export async function collectFailure(test: FailedTest, error: unknown): Promise<FailureReport> {
  const { message, stack } = errorText(error);
  const title = test.title ?? "failed test";
  const report: FailureReport = {
    title,
    parent: test.parent,
    file: test.file,
    platform: await platform(),
    message,
    stack,
    accessibilityIds: [],
  };

  try {
    const xml = await driver.getPageSource();
    report.accessibilityIds = accessibilityIds(xml);
    await mkdir(proposalsDir, { recursive: true });
    const screenPath = path.join(proposalsDir, `${proposalSlug(title)}.xml`);
    await writeFile(screenPath, xml);
    report.screenPath = screenPath;
    report.screenSource =
      xml.length > 12_000
        ? `${xml.slice(0, 12_000)}\n…(truncated; full hierarchy is ${screenPath})`
        : xml;
  } catch {
    /* page source is optional context */
  }

  try {
    report.apiLog = formatApiLog(getMitm().entries);
  } catch {
    report.apiLog = "(MITM proxy was not running)";
  }

  try {
    const png = await driver.takeScreenshot();
    await mkdir(proposalsDir, { recursive: true });
    const screenshotPath = path.join(proposalsDir, `${proposalSlug(title)}.png`);
    await writeFile(screenshotPath, Buffer.from(png, "base64"));
    report.screenshotPath = screenshotPath;
    report.screenshotBase64 = png;
  } catch {
    /* screenshot is optional context */
  }
  return report;
}

export async function diagnoseFailure(report: FailureReport): Promise<string> {
  await mkdir(proposalsDir, { recursive: true });
  const file = path.join(proposalsDir, `${proposalSlug(report.title)}.md`);
  let previousProposal: string | undefined;
  try {
    previousProposal = await readFile(file, "utf8");
  } catch {
    previousProposal = undefined;
  }

  const rules = await readFile(path.join(repoRoot, ".cursor/rules/suggestive-heal.mdc"), "utf8");
  const agent = await Agent.create({
    apiKey: process.env.CURSOR_API_KEY,
    model: { id: process.env.MARLOW_HEAL_MODEL ?? "composer-2.5" },
    name: "marlow-suggestive-heal",
    mode: "plan",
    tools: ["read", "grep", "glob", "ls"],
    local: { cwd: repoRoot, settingSources: ["project"] },
  });

  try {
    const { screenshotBase64, ...context } = report;
    const run = await agent.send({
      text: diagnosisPrompt({ ...context, previousProposal }, rules),
      images: screenshotBase64 ? [{ data: screenshotBase64, mimeType: "image/png" }] : undefined,
    });
    const result = await run.wait();
    const body =
      result.status === "finished" && result.result
        ? result.result
        : `Diagnosis did not finish (${result.status}). ${result.error?.message ?? ""}`.trim();
    await writeFile(file, `# ${report.title}\n\n${body}\n`);
    return file;
  } finally {
    await agent[Symbol.asyncDispose]();
  }
}
