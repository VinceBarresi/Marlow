import { expect, test } from "@playwright/test";
import { CheckoutPage } from "../pages/checkout.page";
import { OrderPage } from "../pages/order.page";
import { loginAsCustomer } from "../support/login";

test.describe("gift receipt e2e", () => {
  test("checkout with gift message and download receipt", async ({ page }) => {
    await loginAsCustomer(page);
    const products = await page.request.get("/api/products");
    const sku = ((await products.json()).products as { sku: string; available: number }[]).find(
      (row) => row.available > 0,
    )!.sku;
    await page.request.put("/api/cart/items", { data: { sku, quantity: 1 } });

    const checkout = new CheckoutPage(page);
    await checkout.goto();
    await checkout.fillGiftMessage("With love");
    await checkout.submit();
    await checkout.expectOnConfirmed();

    const number = page.url().match(/\/orders\/([^/]+)\/confirmed/)![1];
    const order = new OrderPage(page);
    await order.goto(number);
    await order.expectGiftMessage("With love");
    const download = await order.downloadReceipt();
    expect(download.suggestedFilename()).toMatch(/receipt-/);
  });
});
