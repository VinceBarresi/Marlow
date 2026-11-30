import { expect, test } from "@playwright/test";
import { loginPage } from "../harness";

test.describe("flash sale (Clock + Page + Route)", () => {
  test("banner countdown then expire via clock", async ({ page }) => {
    await loginPage(page);

    const endsAt = new Date(Date.now() + 60_000).toISOString();
    await page.route("**/api/sale", async (route) => {
      expect(route.request().method()).toBe("GET");
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ active: true, endsAt, label: "Catalog flash sale" }),
      });
    });

    await page.clock.install({ time: new Date() });
    await page.goto("/");
    await expect(page.getByTestId("sale-banner")).toBeVisible();
    await expect(page.getByTestId("sale-label")).toHaveText("Catalog flash sale");
    await expect(page.getByTestId("sale-countdown")).toBeVisible();

    await page.clock.fastForward("01:30");
    await expect(page.getByTestId("sale-ended")).toBeVisible({ timeout: 5_000 });

    await page.unroute("**/api/sale");
  });

  test("clock helpers + live sale API", async ({ page, request }) => {
    await loginPage(page);
    const sale = await request.get("/api/sale");
    await expect(sale).toBeOK();
    const body = await sale.json();
    expect(body).toEqual(
      expect.objectContaining({
        active: expect.any(Boolean),
        endsAt: expect.any(String),
        label: expect.any(String),
      }),
    );

    await page.clock.install();
    await page.clock.setFixedTime(new Date("2030-01-01T12:00:00.000Z"));
    await page.clock.setSystemTime(new Date("2030-01-01T12:00:00.000Z"));
    await page.clock.pauseAt(new Date("2030-01-01T12:00:05.000Z"));
    await page.clock.runFor(1000);
    await page.clock.resume();
  });
});
