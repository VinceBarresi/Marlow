import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  accessibilityIds,
  diagnosisPrompt,
  formatApiLog,
  healEnabled,
  proposalSlug,
  ruleBody,
} from "./report.ts";

test("proposal slug keeps a stable file name", () => {
  assert.equal(proposalSlug("Gift receipt shows the message"), "gift-receipt-shows-the-message");
  assert.equal(proposalSlug("***"), "failure");
});

test("accessibility ids come from the page source", () => {
  const xml = `
    <XCUIElementTypeButton name="account-logout" label="Sign out"/>
    <android.view.View content-desc="product-image-BED-10331"/>
    <android.view.View content-desc="product-BED-10331"/>
  `;
  assert.deepEqual(accessibilityIds(xml), [
    "account-logout",
    "Sign out",
    "product-image-BED-10331",
    "product-BED-10331",
  ]);
});

test("formatApiLog keeps method, path, and status", () => {
  assert.equal(
    formatApiLog([
      { method: "POST", path: "/api/login", statusCode: 401, responseBody: '{"error":"invalid"}' },
      { method: "GET", path: "/api/products?page=1" },
    ]),
    'POST /api/login 401\n  response: {"error":"invalid"}\nGET /api/products?page=1 (no response)',
  );
  assert.equal(formatApiLog([]), "(no requests recorded)");
});

test("the prompt asks for the cause and a matching fix", async () => {
  const previous = process.env.CURSOR_API_KEY;
  const heal = process.env.MARLOW_HEAL;
  delete process.env.CURSOR_API_KEY;
  process.env.MARLOW_HEAL = "1";
  assert.equal(healEnabled(), false);
  process.env.CURSOR_API_KEY = "cursor_test";
  process.env.MARLOW_HEAL = "0";
  assert.equal(healEnabled(), false);
  process.env.MARLOW_HEAL = "1";
  assert.equal(healEnabled(), true);
  if (previous === undefined) delete process.env.CURSOR_API_KEY;
  else process.env.CURSOR_API_KEY = previous;
  if (heal === undefined) delete process.env.MARLOW_HEAL;
  else process.env.MARLOW_HEAL = heal;

  const rules = await readFile(
    new URL("../../.cursor/rules/suggestive-heal.mdc", import.meta.url),
    "utf8",
  );
  assert.match(ruleBody(rules), /Do not edit files/);
  assert.equal(ruleBody(rules).includes("alwaysApply"), false);

  const prompt = diagnosisPrompt(
    {
      title: "signs out",
      parent: "account",
      file: "appium/specs/login.spec.ts",
      platform: "android",
      message: "account-logout still not displayed after 15000ms",
      stack: "at AccountScreen.signOut (appium/screens/account.screen.ts:40:5)",
      accessibilityIds: ["shop-title"],
      screenSource: '<android.view.View content-desc="shop-title"/>',
      screenPath: "appium/heal/proposals/signs-out.xml",
      apiLog: 'POST /api/login 500\n  response: {"error":"down"}',
      previousProposal: "Scroll the logout button into view.",
    },
    rules,
  );
  assert.match(prompt, /Do not edit files/);
  assert.match(prompt, /Do not default to a scroll/);
  assert.match(prompt, /## Cause/);
  assert.match(prompt, /## Fix/);
  assert.match(prompt, /account-logout still not displayed/);
  assert.match(prompt, /POST \/api\/login 500/);
  assert.match(prompt, /content-desc="shop-title"/);
  assert.match(prompt, /signs-out\.xml/);
  assert.match(prompt, /Scroll the logout button into view/);
  assert.match(prompt, /that fix was wrong/);
});
