import { expect, test, type APIRequestContext } from "@playwright/test";

const expYear = new Date().getFullYear() + 2;

async function login(request: APIRequestContext) {
  expect(
    (
      await request.post("/api/login", {
        data: { email: "customer@marlow.test", password: "datalab" },
      })
    ).status(),
  ).toBe(200);
}

test.describe("gift message + receipt API", () => {
  test("stores giftMessage and serves receipt", async ({ request }) => {
    await login(request);
    const products = await request.get("/api/products");
    const product = ((await products.json()).products as { sku: string; available: number }[]).find(
      (row) => row.available > 0,
    );
    expect(product).toBeTruthy();
    await request.put("/api/cart/items", { data: { sku: product!.sku, quantity: 1 } });
    const checkout = await request.post("/api/checkout", {
      data: {
        fulfillment: "ship",
        shipName: "Mina Adler",
        shipLine1: "100 Congress Ave",
        shipCity: "Austin",
        shipRegion: "TX",
        shipPostalCode: "78701",
        giftMessage: "Happy birthday",
        card: { number: "4242424242424242", expMonth: 12, expYear, cvc: "123" },
        saveCard: false,
      },
    });
    expect(checkout.status()).toBe(201);
    const number = (await checkout.json()).order.number as string;
    const detail = await request.get(`/api/orders/${number}`);
    expect((await detail.json()).order.giftMessage).toBe("Happy birthday");
    const receipt = await request.get(`/api/orders/${number}/receipt`);
    expect(receipt.status()).toBe(200);
    expect(receipt.headers()["content-disposition"]).toMatch(/attachment/);
    expect(await receipt.text()).toMatch(/Gift message: Happy birthday/);
  });
});
