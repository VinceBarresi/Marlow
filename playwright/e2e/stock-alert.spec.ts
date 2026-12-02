import { expect, test, type APIRequestContext } from "@playwright/test";
import { seedPassword, seedUsers } from "../../fixtures/seedUsers";
import { stockAlertEndpoints } from "../../cypress/fixtures/endpoints/stockAlertEndpoints";
import { AccountPage } from "../pages/account.page";
import { LoginPage } from "../pages/login.page";
import { playwrightCustomer } from "../support/login";

const sku = "BTH-10182";
const expYear = new Date().getFullYear() + 2;

async function prepareNotice(request: APIRequestContext, shipName: string) {
  const product = await request.get(stockAlertEndpoints.product(sku));
  expect(product.status()).toBe(200);
  const item = (await product.json()).product as { name: string; available: number };

  if (item.available > 0) {
    expect(
      (
        await request.put(stockAlertEndpoints.cartItems, {
          data: { sku, quantity: item.available },
        })
      ).status(),
    ).toBe(200);
    const checkout = await request.post(stockAlertEndpoints.checkout, {
      data: {
        fulfillment: "ship",
        shipName,
        shipLine1: "100 Congress Ave",
        shipCity: "Austin",
        shipRegion: "TX",
        shipPostalCode: "78701",
        card: { number: "4242424242424242", expMonth: 12, expYear, cvc: "123" },
        saveCard: false,
      },
    });
    expect(checkout.status()).toBe(201);
  }

  expect((await request.post(stockAlertEndpoints.alerts, { data: { sku } })).status()).toBe(201);
  expect(
    (
      await request.post("/api/login", {
        data: { email: seedUsers.staff.email, password: seedPassword },
      })
    ).status(),
  ).toBe(200);
  const received = await request.post(stockAlertEndpoints.receive(sku), { data: { quantity: 1 } });
  expect(received.status()).toBe(200);
  expect((await received.json()).notified).toBeGreaterThan(0);
  return item.name;
}

test.describe("back-in-stock notice", () => {
  test("shows the API-created notice after signing in", async ({ page, request }) => {
    const who = playwrightCustomer();
    expect(
      (
        await request.post("/api/login", { data: { email: who.email, password: who.password } })
      ).status(),
    ).toBe(200);

    const productName = await prepareNotice(request, who.name);

    const login = new LoginPage(page);
    await login.goto();
    await login.signIn(who.email, who.password);

    const account = new AccountPage(page);
    await account.goto();
    await account.expectNotice(`${productName} is back in stock`);
  });
});
