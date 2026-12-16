import { expect, test, type APIRequestContext } from "@playwright/test";
import { sampleGiftMessage } from "../../fixtures/giftMessage";
import { playwrightCustomer } from "../support/login";

const expYear = new Date().getFullYear() + 2;

async function login(request: APIRequestContext) {
  const who = playwrightCustomer();
  expect(
    (
      await request.post("/api/login", {
        data: { email: who.email, password: who.password },
      })
    ).status(),
  ).toBe(200);
  return who;
}

test.describe("gift message + receipt API", () => {
  test("stores giftMessage and serves receipt", async ({ request }) => {
    const who = await login(request);
    const products = await request.get("/api/products");
    const product = ((await products.json()).products as { sku: string; available: number }[]).find(
      (row) => row.available > 0,
    );
    expect(product).toBeTruthy();
    await request.put("/api/cart/items", { data: { sku: product!.sku, quantity: 1 } });
    const checkout = await request.post("/api/checkout", {
      data: {
        fulfillment: "ship",
        shipName: who.name,
        shipLine1: "100 Congress Ave",
        shipCity: "Austin",
        shipRegion: "TX",
        shipPostalCode: "78701",
        giftMessage: sampleGiftMessage,
        card: { number: "4242424242424242", expMonth: 12, expYear, cvc: "123" },
        saveCard: false,
      },
    });
    expect(checkout.status()).toBe(201);
    const number = (await checkout.json()).order.number as string;
    const detail = await request.get(`/api/orders/${number}`);
    expect((await detail.json()).order.giftMessage).toBe(sampleGiftMessage);
    const receipt = await request.get(`/api/orders/${number}/receipt`);
    expect(receipt.status()).toBe(200);
    expect(receipt.headers()["content-disposition"]).toMatch(/attachment/);
    expect(await receipt.text()).toContain(`Gift message: ${sampleGiftMessage}`);
  });
});
