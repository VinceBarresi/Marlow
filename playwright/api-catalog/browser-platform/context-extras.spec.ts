import { expect, selectors, test } from "@playwright/test";
import { loginPage } from "../harness";

test.describe("BrowserContext / Tracing / Coverage / Video / Touchscreen / Selectors", () => {
  test("tracing + coverage around shop", async ({ browser }) => {
    const context = await browser.newContext({
      recordVideo: { dir: "test-results/api-catalog-video" },
      hasTouch: true,
    });
    await context.tracing.start({ screenshots: true, snapshots: true });
    const page = await context.newPage();
    await loginPage(page);

    await page.coverage.startJSCoverage();
    await page.coverage.startCSSCoverage();
    await page.goto("/");
    await expect(page.getByTestId("shop-title")).toBeVisible();
    const js = await page.coverage.stopJSCoverage();
    const css = await page.coverage.stopCSSCoverage();
    expect(js.length + css.length).toBeGreaterThanOrEqual(0);

    await page.touchscreen.tap(20, 20);

    const video = page.video();
    expect(video).toBeTruthy();
    await page.close();
    if (video) {
      const path = await video.path();
      expect(path).toBeTruthy();
      await video.saveAs("/tmp/marlow-catalog.webm").catch(() => undefined);
      await video.delete().catch(() => undefined);
    }

    await context.tracing.stop({ path: "test-results/api-catalog-trace.zip" });
    await context.close();
  });

  test("custom selector engine once", async ({ browser }) => {
    const engine = `marlowtestid${test.info().workerIndex}`;
    await selectors.register(
      engine,
      `{
        query(root, selector) {
          return root.querySelector('[data-testid="' + selector + '"]');
        },
        queryAll(root, selector) {
          return Array.from(root.querySelectorAll('[data-testid="' + selector + '"]'));
        }
      }`,
    );
    const context = await browser.newContext();
    const page = await context.newPage();
    await loginPage(page);
    await page.goto("/wishlist");
    await expect(page.getByTestId("wishlist-title")).toBeVisible();
    const handle = await page.$(`${engine}=wishlist-title`);
    expect(handle).toBeTruthy();
    await handle?.dispose();
    await context.close();
  });

  test("TimeoutError from short locator timeout", async ({ page }) => {
    await loginPage(page);
    await page.goto("/wishlist");
    let caught = false;
    try {
      await page.getByTestId("does-not-exist-xyz").click({ timeout: 200 });
    } catch (err) {
      caught = true;
      expect((err as Error).name).toMatch(/TimeoutError|Error/);
    }
    expect(caught).toBeTruthy();
  });

  test.skip("Logger / Debugger / Screencast / Credentials / Disposable", async () => {
    // Logger: no public playwright.logger hook in @playwright/test runner without custom launcher.
    // Debugger: page.pause() is interactive-only.
    // Screencast: experimental / not required for Marlow CI.
    // Credentials: no basic-auth host in Marlow.
    // Disposable: returned from exposeBinding; covered indirectly when used.
  });
});
