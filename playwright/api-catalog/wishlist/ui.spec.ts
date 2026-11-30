import { expect, test } from "@playwright/test";
import { firstInStockSku, loginPage } from "../harness";

test.describe("wishlist UI (Page / Locator / Dialog / Keyboard / Mouse)", () => {
  test("add from product, list, confirm remove", async ({ page }) => {
    await loginPage(page);
    const sku = await firstInStockSku(page.request);

    page.once("console", (msg) => {
      expect(msg.type()).toBeTruthy();
      expect(msg.text()).toBeDefined();
      void msg.args();
      void msg.location();
      void msg.page();
    });

    page.once("dialog", async (dialog) => {
      expect(["confirm", "alert", "prompt", "beforeunload"]).toContain(dialog.type());
      expect(dialog.message()).toContain(sku);
      expect(dialog.defaultValue()).toBeDefined();
      expect(dialog.page()).toBeTruthy();
      await dialog.accept();
    });

    await page.goto(`/products/${sku}`);
    await expect(page).toHaveURL(new RegExp(`/products/${sku}`));
    await expect(page.getByTestId("product-wishlist-add")).toBeVisible();
    await page.getByTestId("product-wishlist-add").click();
    await expect(page.getByTestId("product-wishlist-message")).toContainText(/wishlist/i);

    await page.goto("/wishlist");
    await expect(page.getByTestId("wishlist-title")).toBeVisible();
    await expect(page.getByTestId(`wishlist-item-${sku}`)).toBeVisible();

    await page.getByTestId(`wishlist-remove-${sku}`).click();
    await expect(page.getByTestId(`wishlist-item-${sku}`)).toHaveCount(0);
  });

  test("empty wishlist + locator / keyboard sweep", async ({ page }) => {
    await loginPage(page);
    const api = page.request;
    const current = await (await api.get("/api/wishlist")).json();
    for (const item of current.items as { sku: string }[]) {
      await api.delete(`/api/wishlist/items/${encodeURIComponent(item.sku)}`);
    }

    await page.goto("/wishlist");
    await expect(page).toHaveTitle(/Marlow|wishlist|Shop/i);
    const empty = page.getByTestId("wishlist-empty");
    await expect(empty).toBeVisible();
    await expect(empty).toBeAttached();
    await expect(empty).toBeInViewport();
    await expect(empty).not.toBeHidden();
    expect(await empty.count()).toBe(1);
    expect(await empty.innerText()).toMatch(/empty/i);
    expect(await empty.textContent()).toBeTruthy();
    expect(await empty.isVisible()).toBeTruthy();
    expect(await empty.boundingBox()).toBeTruthy();
    await empty.scrollIntoViewIfNeeded();
    await empty.highlight();
    await empty.blur();
    await empty.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.type("");
    await page.mouse.move(10, 10);
    await page.mouse.down();
    await page.mouse.up();
    await page.mouse.wheel(0, 10);
  });
});
