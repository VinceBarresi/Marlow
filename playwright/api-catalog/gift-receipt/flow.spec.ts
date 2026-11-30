import { expect, test } from "@playwright/test";
import { firstInStockSku, loginPage } from "../harness";

const expYear = new Date().getFullYear() + 2;

test.describe.configure({ mode: "serial" });

test.describe("gift message + receipt (Keyboard / Download / APIResponse)", () => {
  test("type gift message, checkout, download receipt", async ({ page }) => {
    await loginPage(page);
    const sku = await firstInStockSku(page.request);
    // Shared seed customer cart — set immediately before submit to avoid parallel races.
    expect(
      (await page.request.put("/api/cart/items", { data: { sku, quantity: 1 } })).ok(),
    ).toBeTruthy();

    await page.goto("/checkout");
    await expect(page.getByTestId("checkout-title")).toBeVisible({ timeout: 15_000 });
    const gift = page.getByTestId("gift-message");
    await gift.click();
    await page.keyboard.type("Happy birthday from Marlow");
    await expect(gift).toHaveValue(/Happy birthday/);

    expect(
      (await page.request.put("/api/cart/items", { data: { sku, quantity: 1 } })).ok(),
    ).toBeTruthy();
    const checkoutResponse = page.waitForResponse(
      (res) => res.url().includes("/api/checkout") && res.request().method() === "POST",
    );
    await page.getByTestId("checkout-submit").click();
    const checkout = await checkoutResponse;
    expect(checkout.status(), await checkout.text()).toBe(201);
    await expect(page).toHaveURL(/\/orders\/.+\/confirmed/, { timeout: 20_000 });
    const number = page.url().match(/\/orders\/([^/]+)\/confirmed/)?.[1];
    expect(number).toBeTruthy();

    await page.goto(`/orders/${number}`);
    await expect(page.getByTestId("order-gift-message")).toContainText("Happy birthday");

    const downloadPromise = page.waitForEvent("download");
    await page.getByTestId("order-download-receipt").click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/receipt-/);
    expect(download.url()).toContain("/receipt");
    expect(download.page()).toBeTruthy();
    const failure = await download.failure();
    expect(failure).toBeNull();
    const path = await download.path();
    expect(path).toBeTruthy();
    const stream = await download.createReadStream();
    expect(stream).toBeTruthy();
    await download.saveAs(`/tmp/marlow-receipt-${number}.txt`);
    await download.delete();

    const receipt = await page.request.get(`/api/orders/${number}/receipt`);
    await expect(receipt).toBeOK();
    expect(receipt.headers()["content-disposition"]).toMatch(/attachment/);
    expect(await receipt.text()).toMatch(/Marlow receipt|Gift message/i);
  });

  test("API checkout with giftMessage", async ({ request }) => {
    await request.post("/api/login", {
      data: { email: "customer@marlow.test", password: "datalab" },
    });
    const sku = await firstInStockSku(request);
    await request.put("/api/cart/items", { data: { sku, quantity: 1 } });
    const checkout = await request.post("/api/checkout", {
      data: {
        fulfillment: "ship",
        shipName: "Mina Adler",
        shipLine1: "100 Congress Ave",
        shipCity: "Austin",
        shipRegion: "TX",
        shipPostalCode: "78701",
        giftMessage: "For you",
        card: { number: "4242424242424242", expMonth: 12, expYear, cvc: "123" },
        saveCard: false,
      },
    });
    expect(checkout.status()).toBe(201);
    const body = await checkout.json();
    const detail = await request.get(`/api/orders/${body.order.number}`);
    expect((await detail.json()).order.giftMessage).toBe("For you");
  });
});
