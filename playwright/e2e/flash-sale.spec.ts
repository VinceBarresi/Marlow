import { expect, test } from "@playwright/test";
import { ShopPage } from "../pages/shop.page";
import { loginAsCustomer } from "../support/login";

test.describe("flash sale e2e", () => {
  test("shows sale banner when active", async ({ page }) => {
    await loginAsCustomer(page);
    const endsAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    await page.route("**/api/sale", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ active: true, endsAt, label: "E2E flash sale" }),
      });
    });
    const shop = new ShopPage(page);
    await shop.goto();
    // Deliberate: the banner id is sale-banner, not this.
    await expect(page.getByTestId("sale-banner-retired")).toBeVisible();
    await shop.expectSaleBanner("E2E flash sale");
  });
});
