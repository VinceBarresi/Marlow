import { execFileSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import path from "node:path";
import type { Reporter, TestCase, TestResult } from "@playwright/test/reporter";
import {
  failureFileName,
  networkFromTraceJsonl,
  type BrowserFailure,
} from "../../heal/browser/report.ts";
import { writeFailure } from "../../heal/browser/record.ts";

function relative(file: string): string {
  const root = process.cwd();
  return file.startsWith(`${root}/`) ? file.slice(root.length + 1) : file;
}

function attachmentText(attachment: { path?: string; body?: Buffer }): string | undefined {
  if (attachment.body) return attachment.body.toString("utf8").slice(0, 12000);
  if (!attachment.path) return undefined;
  return readFileSync(attachment.path, "utf8").slice(0, 12000);
}

function traceNetwork(tracePath: string | undefined): string {
  if (!tracePath) return "(no trace)";
  try {
    const entry = execFileSync(
      "python3",
      [
        "-c",
        "import sys, zipfile\n" +
          "z = zipfile.ZipFile(sys.argv[1])\n" +
          "names = [n for n in z.namelist() if n.endswith('.trace')]\n" +
          "sys.stdout.write(z.read(names[0]).decode('utf8', 'replace') if names else '')",
        tracePath,
      ],
      { encoding: "utf8", maxBuffer: 20_000_000 },
    );
    return networkFromTraceJsonl(entry);
  } catch {
    return "(trace could not be read)";
  }
}

class HealReporter implements Reporter {
  onTestEnd(test: TestCase, result: TestResult): void {
    const file = relative(test.location.file);
    const failure: BrowserFailure = {
      framework: "playwright",
      title: test.title,
      parent: test.parent.title,
      file,
      project: test.parent.project()?.name,
      message: "",
      stack: "",
      apiLog: "(no trace)",
    };
    const recorded = path.join(process.cwd(), "heal/failures", failureFileName(failure));
    if (result.status === "passed" || result.status === "skipped") {
      rmSync(recorded, { force: true });
      return;
    }
    if (result.status !== "failed" && result.status !== "timedOut") return;

    const error = result.error ?? result.errors[0];
    const screenshot = result.attachments.find((item) => item.name === "screenshot");
    const context = result.attachments.find((item) => item.name === "error-context");
    const trace = result.attachments.find((item) => item.name === "trace");
    failure.message = error?.message ?? result.status;
    failure.stack = error?.stack ?? "";
    failure.dom = context ? attachmentText(context) : undefined;
    failure.apiLog = traceNetwork(trace?.path);
    failure.screenshotPath = screenshot?.path;
    writeFailure(failure);
  }
}

export default HealReporter;
