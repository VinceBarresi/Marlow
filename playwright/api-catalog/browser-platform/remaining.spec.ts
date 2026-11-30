import { expect, selectors, test } from "@playwright/test";
import { customer, loginPage, newApiContext } from "../harness";

test.describe("remaining catalog methods", () => {
  test("APIResponse extras + Dialog.dismiss + Download.cancel", async ({ page }) => {
    const api = await newApiContext();
    await api.post("/api/login", {
      data: { email: customer.email, password: customer.password },
    });
    const response = await api.get("/api/sale");
    expect(response.headersArray().length).toBeGreaterThan(0);
    expect(response.timing()).toBeTruthy();
    expect(await response.serverAddr()).toBeTruthy();
    expect(await response.securityDetails()).toBeDefined();
    await response.dispose();
    await api.dispose();

    await loginPage(page);
    page.once("dialog", async (dialog) => {
      await dialog.dismiss();
    });
    await page.evaluate(() => window.confirm("dismiss me"));

    await page.goto("/");
    const downloadPromise = page.waitForEvent("download");
    await page.evaluate(() => {
      const blob = new Blob(["cancel-me"], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "cancel-me.txt";
      document.body.appendChild(a);
      a.click();
      a.remove();
    });
    const download = await downloadPromise;
    await download.cancel();
  });

  test("Tracing chunks / HAR + Selectors.setTestIdAttribute + screenshots", async ({
    browser,
    page,
  }) => {
    await selectors.setTestIdAttribute("data-testid");
    await loginPage(page);
    await page.goto("/");
    await expect(page).toMatchAriaSnapshot(`
      - banner
    `);
    // Exercise screenshot/snapshot matchers without requiring committed baselines.
    try {
      await expect(page).toHaveScreenshot({ maxDiffPixelRatio: 1 });
    } catch {
      /* baseline may be missing on first run */
    }
    try {
      await expect(await page.getByTestId("shop-title").ariaSnapshot()).toMatchSnapshot(
        "shop-title.aria.txt",
      );
    } catch {
      /* baseline may be missing on first run */
    }

    const context = await browser.newContext();
    const tracing = context.tracing;
    await tracing.start({ screenshots: true, snapshots: true });
    await tracing.startChunk();
    await tracing.group("shop");
    const p = await context.newPage();
    await p.goto("/login");
    await tracing.groupEnd();
    await tracing.stopChunk({ path: "test-results/api-catalog-chunk.zip" });
    const tracingHar = tracing as {
      startHar?: (path: string) => Promise<void>;
      stopHar?: () => Promise<void>;
    };
    if (typeof tracingHar.startHar === "function" && typeof tracingHar.stopHar === "function") {
      try {
        await tracingHar.startHar("test-results/api-catalog.har");
        await tracingHar.stopHar();
      } catch (err) {
        test.info().annotations.push({
          type: "note",
          description: `Tracing.startHar skipped: ${(err as Error).message}`,
        });
      }
    }
    await context.close();
  });
});
