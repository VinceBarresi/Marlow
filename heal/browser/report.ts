import { createHash } from "node:crypto";
import { capBody, formatApiLog, requestPath, type TrafficEntry } from "./traffic.ts";

export type { TrafficEntry };
export { capBody, formatApiLog, keepTraffic, requestPath } from "./traffic.ts";

export type BrowserFailure = {
  framework: "cypress" | "playwright";
  title: string;
  parent?: string;
  file?: string;
  project?: string;
  message: string;
  stack: string;
  dom?: string;
  apiLog: string;
  screenshotPath?: string;
};

export function proposalSlug(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "failure";
}

export function failureFileName(
  failure: Pick<BrowserFailure, "framework" | "file" | "title">,
): string {
  const hash = createHash("sha1")
    .update(`${failure.framework}:${failure.file ?? ""}:${failure.title}`)
    .digest("hex")
    .slice(0, 8);
  return `${failure.framework}-${proposalSlug(failure.title)}-${hash}.json`;
}

/** Pull API traffic out of a Playwright trace JSONL stream. */
export function networkFromTraceJsonl(jsonl: string): string {
  const entries: TrafficEntry[] = [];
  for (const line of jsonl.split("\n")) {
    if (!line.includes("request")) continue;
    let event: {
      type?: string;
      snapshot?: {
        request?: { method?: string; url?: string; postData?: { text?: string } | string };
        response?: { status?: number; content?: { text?: string; mimeType?: string } };
      };
    };
    try {
      event = JSON.parse(line) as typeof event;
    } catch {
      continue;
    }
    const request = event.snapshot?.request;
    if (!request?.url || !request.method) continue;
    const response = event.snapshot?.response;
    const post = request.postData;
    const requestBody = capBody(typeof post === "string" ? post : post?.text);
    const mime = response?.content?.mimeType ?? "";
    const responseBody =
      mime.startsWith("image/") || mime.startsWith("font/")
        ? "(binary)"
        : capBody(response?.content?.text);
    entries.push({
      method: request.method,
      path: requestPath(request.url),
      status: response?.status,
      requestBody,
      responseBody,
    });
  }
  return formatApiLog(entries);
}

export function ruleBody(markdown: string): string {
  return markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, "").trim();
}

export function diagnosisPrompt(
  failures: BrowserFailure[],
  rules: string,
  previous: string,
): string {
  const blocks = failures.map((failure, index) => {
    return `### Failure ${index + 1}
Test: ${failure.parent ? `${failure.parent} ` : ""}${failure.title}
Framework: ${failure.framework}
File: ${failure.file ?? "(unknown)"}
Project: ${failure.project ?? "(none)"}
Screenshot: ${failure.screenshotPath ?? "(none)"}

Error:
${failure.message}

Stack:
${failure.stack.slice(0, 4000)}

Current screen (DOM or accessibility snapshot):
${failure.dom?.slice(0, 6000) ?? "(no page — API test, or the page was not captured)"}

Network traffic (method, path, status, request body, response body):
${failure.apiLog}`;
  });

  return `${ruleBody(rules)}

Apply one fix for the failures below. Edit the failing spec and, when the selector or expected value lives there, its page object. Then stop.

Where the network log shows a gateway call for this screen, wait for that response, then assert the element. Leave the element timeout at the framework default.

Read the failing file path. Under mock-ui/, the intercept or route body is the scenario: leave it. Outside that folder, a stubbed response body is a mistake: spy on the live call.

${blocks.join("\n\n")}

Previous fix for these tests:
${previous.trim() ? previous.trim().slice(0, 4000) : "(none — this is the first attempt)"}`;
}
