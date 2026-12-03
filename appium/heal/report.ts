export type FailureReport = {
  title: string;
  parent?: string;
  file?: string;
  platform: "ios" | "android" | "unknown";
  message: string;
  stack: string;
  accessibilityIds: string[];
  /** Accessibility tree at the moment of failure. */
  screenSource?: string;
  screenPath?: string;
  apiLog?: string;
  screenshotPath?: string;
  screenshotBase64?: string;
  previousProposal?: string;
};

export function healEnabled(): boolean {
  if (process.env.MARLOW_HEAL === "0") return false;
  return Boolean(process.env.CURSOR_API_KEY);
}

export function proposalSlug(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "failure";
}

/** Ids and labels from an Appium page source, capped so the prompt stays small. */
export function accessibilityIds(xml: string): string[] {
  const ids = new Set<string>();
  for (const match of xml.matchAll(/(?:content-desc|name|label|resource-id)="([^"]*)"/g)) {
    const value = match[1].trim();
    if (!value || value.length > 80) continue;
    ids.add(value);
  }
  return [...ids].slice(0, 200);
}

export function formatApiLog(
  entries: Array<{
    method: string;
    path: string;
    statusCode?: number;
    requestBody?: string;
    responseBody?: string;
  }>,
): string {
  if (entries.length === 0) return "(no requests recorded)";
  return entries
    .slice(-40)
    .map((entry) => {
      const lines = [`${entry.method} ${entry.path} ${entry.statusCode ?? "(no response)"}`];
      if (entry.requestBody) lines.push(`  request: ${entry.requestBody}`);
      if (entry.responseBody) lines.push(`  response: ${entry.responseBody}`);
      return lines.join("\n");
    })
    .join("\n");
}

/** Drop YAML frontmatter so the agent sees the rule body. */
export function ruleBody(markdown: string): string {
  return markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, "").trim();
}

export function diagnosisPrompt(report: FailureReport, rules: string): string {
  const ids = report.accessibilityIds.length
    ? report.accessibilityIds.join("\n")
    : "(none captured)";
  const previous = report.previousProposal?.trim()
    ? report.previousProposal.trim().slice(0, 6000)
    : "(none — this is the first failure of this test)";

  return `${ruleBody(rules)}

Evidence for this failure:

Test: ${report.parent ? `${report.parent} ` : ""}${report.title}
File: ${report.file ?? "(unknown)"}
Platform: ${report.platform}
Screenshot: ${report.screenshotPath ?? "(none)"}

Error:
${report.message}

Stack:
${report.stack.slice(0, 8000)}

Current screen:
A screenshot is attached. The hierarchy below is the accessibility tree at the moment of failure (${report.screenPath ?? "not saved"}).
${report.screenSource ?? ids}

Network traffic (method, path, status, request body, response body):
${report.apiLog ?? "(not captured)"}

Previous fix for this test:
${previous}`;
}
