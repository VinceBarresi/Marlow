const traffic: {
  method: string;
  path: string;
  status?: number;
  requestBody?: string;
  responseBody?: string;
}[] = [];

function capBody(body: unknown): string | undefined {
  if (body == null || body === "") return undefined;
  if (typeof body === "object" && ArrayBuffer.isView(body as ArrayBufferView)) return "(binary)";
  const text = typeof body === "string" ? body : JSON.stringify(body);
  if (!text) return undefined;
  return text.length > 2000 ? `${text.slice(0, 2000)}…` : text;
}

function requestPath(url: string): string {
  try {
    const parsed = new URL(url, "http://localhost");
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return url;
  }
}

function formatApiLog(
  entries: {
    method: string;
    path: string;
    status?: number;
    requestBody?: string;
    responseBody?: string;
  }[],
): string {
  const kept = entries
    .filter((entry) => entry.path.includes("/api/") || (entry.status ?? 0) >= 400)
    .slice(-40);
  if (kept.length === 0) return "(no requests recorded)";
  return kept
    .map((entry) => {
      const lines = [`${entry.method} ${entry.path} ${entry.status ?? "(no response)"}`];
      if (entry.requestBody) lines.push(`  request: ${entry.requestBody}`);
      if (entry.responseBody) lines.push(`  response: ${entry.responseBody}`);
      return lines.join("\n");
    })
    .join("\n");
}

function record(entry: {
  method: string;
  path: string;
  status?: number;
  requestBody?: string;
  responseBody?: string;
}): void {
  if (traffic.length >= 80) traffic.shift();
  traffic.push(entry);
}

function requestOptions(args: unknown[]): { method: string; url: string; body?: unknown } {
  const first = args[0];
  if (typeof first === "object" && first !== null && "url" in first) {
    const options = first as { method?: string; url: string; body?: unknown };
    return { method: options.method ?? "GET", url: String(options.url), body: options.body };
  }
  if (typeof args[1] === "string") {
    return { method: String(first), url: args[1], body: args[2] };
  }
  return { method: "GET", url: String(first ?? "") };
}

// Cold Vite compiles the remotes after the load event. Hold the visit until they
// have been evaluated, then let element and API assertions use the default timeout.
Cypress.Commands.overwrite("visit", (originalFn, ...args: unknown[]) => {
  originalFn(...(args as Parameters<typeof originalFn>));
  return cy.window({ timeout: 30_000 }).should((win) => {
    expect(
      (win as Window & { marlowRemotesReady?: boolean }).marlowRemotesReady,
      "catalog and orders modules",
    ).to.eq(true);
  });
});

Cypress.Commands.overwrite("request", function (originalFn, ...args: unknown[]) {
  const options = requestOptions(args);
  return originalFn(...(args as Parameters<typeof originalFn>)).then((response) => {
    record({
      method: options.method.toUpperCase(),
      path: requestPath(options.url),
      status: response.status,
      requestBody: capBody(options.body),
      responseBody: capBody(response.body),
    });
    return response;
  });
});

beforeEach(() => {
  traffic.length = 0;
  cy.intercept({ url: "**", middleware: true }, (req) => {
    req.on("response", (res) => {
      record({
        method: req.method,
        path: requestPath(req.url),
        status: res.statusCode,
        requestBody: capBody(req.body),
        responseBody: capBody(res.body),
      });
    });
  });
});

afterEach(function () {
  const test = this.currentTest;
  if (test?.state !== "failed") return;
  const payload = {
    framework: "cypress" as const,
    title: test.title,
    parent: test.parent?.title,
    file: Cypress.spec.relative,
    message: test.err?.message ?? "",
    stack: test.err?.stack ?? "",
    apiLog: formatApiLog(traffic),
    dom: undefined as string | undefined,
  };
  cy.document({ log: false }).then((doc) => {
    const html = doc.documentElement?.outerHTML ?? "";
    const text = doc.body?.innerText?.trim() ?? "";
    if (html.includes("data-testid") || text.length > 40) payload.dom = html.slice(0, 12000);
    cy.task("recordHealFailure", payload, { log: false });
  });
});
