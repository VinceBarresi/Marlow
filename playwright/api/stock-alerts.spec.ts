import { expect, test, type APIRequestContext } from "@playwright/test";
import { seedPassword, seedUsers } from "../../fixtures/seedUsers";
import { stockAlertEndpoints } from "../../cypress/fixtures/endpoints/stockAlertEndpoints";
import {
  backInStockNotice,
  noticeKeys,
  notificationsBodyKeys,
  receiveBodyKeys,
  stockAlertBodyKeys,
  stockAlertWaiting,
} from "../../cypress/fixtures/models/stockAlertModel";
import { playwrightCustomer } from "../support/login";

const sku = "BTH-10214";
const expYear = new Date().getFullYear() + 2;

async function login(request: APIRequestContext, email: string, password: string) {
  const response = await request.post("/api/login", { data: { email, password } });
  expect(response.status()).toBe(200);
}

test.describe("back-in-stock alerts API", () => {
  test("notifies the customer after staff receives an out-of-stock item", async ({ request }) => {
    const who = playwrightCustomer();
    await login(request, who.email, who.password);

    const productResponse = await request.get(stockAlertEndpoints.product(sku));
    expect(productResponse.status()).toBe(200);
    const item = ((await productResponse.json()).product ?? {}) as {
      name: string;
      available: number;
    };
    expect(typeof item.available).toBe("number");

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
          shipName: who.name,
          shipLine1: "100 Congress Ave",
          shipCity: "Austin",
          shipRegion: "TX",
          shipPostalCode: "78701",
          card: { number: "4242424242424242", expMonth: 12, expYear, cvc: "123" },
          saveCard: false,
        },
      });
      expect(checkout.status()).toBe(201);
      expect((await checkout.json()).order.status).toBe("paid");
    }

    const alert = await request.post(stockAlertEndpoints.alerts, { data: { sku } });
    expect(alert.status()).toBe(201);
    const alertBody = await alert.json();
    expect(Object.keys(alertBody).sort()).toEqual([...stockAlertBodyKeys].sort());
    expect(alertBody).toMatchObject({ sku, ...stockAlertWaiting });

    await login(request, seedUsers.staff.email, seedPassword);
    const received = await request.post(stockAlertEndpoints.receive(sku), {
      data: { quantity: 1 },
    });
    expect(received.status()).toBe(200);
    const receivedBody = await received.json();
    expect(Object.keys(receivedBody).sort()).toEqual([...receiveBodyKeys].sort());
    expect(receivedBody).toMatchObject({ sku, received: 1 });
    expect(receivedBody.available).toBeGreaterThan(0);
    expect(receivedBody.notified).toBeGreaterThan(0);

    await login(request, who.email, who.password);
    const inbox = await request.get(stockAlertEndpoints.notifications);
    expect(inbox.status()).toBe(200);
    const inboxBody = await inbox.json();
    expect(Object.keys(inboxBody).sort()).toEqual([...notificationsBodyKeys]);
    const notice = (inboxBody.notifications as Record<string, unknown>[]).find(
      (row) => row.sku === sku,
    );
    expect(notice).toBeTruthy();
    expect(Object.keys(notice!).sort()).toEqual([...noticeKeys].sort());
    expect(notice!.id).toEqual(expect.any(String));
    expect(String(notice!.id).length).toBeGreaterThan(0);
    expect(notice!.createdAt).toEqual(expect.any(String));
    expect(notice).toMatchObject(backInStockNotice(item.name, sku));
  });
});
