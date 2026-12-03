import assert from "node:assert/strict";
import test from "node:test";
import {
  capBody,
  diagnosisPrompt,
  failureFileName,
  formatApiLog,
  keepTraffic,
  networkFromTraceJsonl,
  proposalSlug,
} from "./report.ts";

test("proposal slug keeps a stable file name", () => {
  assert.equal(
    proposalSlug("shows the sale banner when active"),
    "shows-the-sale-banner-when-active",
  );
  assert.equal(proposalSlug("***"), "failure");
});

test("failure file names stay unique per spec", () => {
  const left = failureFileName({
    framework: "cypress",
    file: "cypress/tests/e2e/shop.cy.ts",
    title: "shows the shop",
  });
  const right = failureFileName({
    framework: "playwright",
    file: "playwright/e2e/shop.spec.ts",
    title: "shows the shop",
  });
  assert.notEqual(left, right);
  assert.match(left, /^cypress-shows-the-shop-[0-9a-f]{8}\.json$/);
});

test("formatApiLog keeps API calls and drops static assets", () => {
  assert.equal(keepTraffic("/src/main.tsx", 200), false);
  assert.equal(keepTraffic("/api/sale", 200), true);
  assert.equal(keepTraffic("/src/missing.png", 404), true);
  assert.equal(
    formatApiLog([
      { method: "GET", path: "/src/main.tsx", status: 200 },
      {
        method: "POST",
        path: "/api/login",
        status: 401,
        responseBody: '{"error":"invalid"}',
      },
    ]),
    'POST /api/login 401\n  response: {"error":"invalid"}',
  );
  assert.equal(formatApiLog([]), "(no requests recorded)");
});

test("capBody truncates long payloads", () => {
  assert.equal(capBody("ok"), "ok");
  assert.equal(capBody("x".repeat(2001))?.endsWith("…"), true);
  assert.equal(capBody(null), undefined);
});

test("networkFromTraceJsonl reads request and response bodies", () => {
  const jsonl = [
    JSON.stringify({
      type: "resource-snapshot",
      snapshot: {
        request: { method: "GET", url: "http://localhost:5173/api/sale" },
        response: {
          status: 200,
          content: { mimeType: "application/json", text: '{"active":true}' },
        },
      },
    }),
    JSON.stringify({
      type: "resource-snapshot",
      snapshot: {
        request: { method: "GET", url: "http://localhost:5173/src/main.tsx" },
        response: { status: 200, content: { mimeType: "text/javascript", text: "ignored" } },
      },
    }),
  ].join("\n");
  assert.equal(networkFromTraceJsonl(jsonl), 'GET /api/sale 200\n  response: {"active":true}');
});

test("diagnosis prompt includes the rule, the screen, and the network log", () => {
  const prompt = diagnosisPrompt(
    [
      {
        framework: "cypress",
        title: "shows the sale banner",
        file: "cypress/tests/e2e/flash-sale.cy.ts",
        message: "expected sale-banner to exist",
        stack: "AssertionError",
        dom: '<div data-testid="shop-search">',
        apiLog: "GET /api/sale 200",
      },
    ],
    "---\ndescription: test\n---\n\nEdit the spec.",
    "",
  );
  assert.match(prompt, /Edit the spec/);
  assert.match(prompt, /data-testid="shop-search"/);
  assert.match(prompt, /GET \/api\/sale 200/);
  assert.match(prompt, /first attempt/);
  assert.match(prompt, /Under mock-ui\/, the intercept or route body is the scenario/);
  assert.match(prompt, /Leave the element timeout at the framework default/);
});
