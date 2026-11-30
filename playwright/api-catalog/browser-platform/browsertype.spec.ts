import { chromium, expect, test } from "@playwright/test";
import { baseURL } from "../harness";

test.describe("BrowserType / Browser / BrowserServer / CDPSession", () => {
  test("launch, name, executablePath, contexts", async () => {
    expect(chromium.name()).toBe("chromium");
    expect(chromium.executablePath()).toBeTruthy();

    const browser = await chromium.launch({ headless: true });
    expect(browser.isConnected()).toBeTruthy();
    expect(browser.version()).toBeTruthy();
    expect(browser.browserType().name()).toBe("chromium");

    const context = await browser.newContext({ baseURL });
    const page = await context.newPage();
    await page.goto("/login");
    expect(browser.contexts().length).toBeGreaterThan(0);
    expect(context.pages().length).toBeGreaterThan(0);

    const session = await context.newCDPSession(page);
    const result = await session.send("Runtime.evaluate", { expression: "1+1" });
    expect(result).toBeTruthy();
    session.on("event", () => undefined);
    await session.detach();

    await context.close();
    await browser.close();
  });

  test("launchServer + connect", async () => {
    const server = await chromium.launchServer({ headless: true });
    expect(server.wsEndpoint()).toMatch(/^ws/);
    expect(server.process()).toBeTruthy();
    const browser = await chromium.connect(server.wsEndpoint());
    expect(browser.isConnected()).toBeTruthy();
    await browser.close();
    await server.close();
  });

  test("connectOverCDP skipped without debug port", async () => {
    test.skip(true, "No shared CDP endpoint in CI; use launchServer/connect instead");
  });

  test("launchPersistentContext", async () => {
    const dir = `/tmp/marlow-pw-profile-${Date.now()}`;
    const context = await chromium.launchPersistentContext(dir, { headless: true, baseURL });
    const page = context.pages()[0] ?? (await context.newPage());
    await page.goto("/login");
    await context.close();
  });
});
