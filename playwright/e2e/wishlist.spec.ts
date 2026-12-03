import { expect, test } from "@playwright/test";
import { WishlistPage } from "../pages/wishlist.page";
import { loginAsCustomer } from "../support/login";
import { waitForRemotes } from "../support/remotes";

test.describe("wishlist e2e", () => {
  test("save from product and remove from list", async ({ page }) => {
    await loginAsCustomer(page);
    const products = await page.request.get("/api/products");
    const sku = ((await products.json()).products as { sku: string; available: number }[]).find(
      (row) => row.available > 0,
    )!.sku;

    await page.goto(`/products/${sku}`);
    await waitForRemotes(page);
    await page.getByTestId("product-wishlist-add").click();
    await expect(page.getByTestId("product-wishlist-message")).toContainText(/wishlist/i);

    const wishlist = new WishlistPage(page);
    await wishlist.goto();
    await wishlist.expectItem(sku);
    await wishlist.remove(sku);
    await expect(page.getByTestId(`wishlist-item-${sku}`)).toHaveCount(0);
  });
});
