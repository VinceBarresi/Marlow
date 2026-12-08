import { expect } from "@playwright/test";
import { seedPassword, seedUsers } from "../../../../fixtures/seedUsers";
import { stockAlertEndpoints } from "../../../../cypress/fixtures/endpoints/stockAlertEndpoints";
import {
  backInStockNotice,
  noticeKeys,
  notificationsBodyKeys,
  receiveBodyKeys,
  stockAlertBodyKeys,
  stockAlertWaiting,
} from "../../../../cypress/fixtures/models/stockAlertModel";
import { playwrightCustomer } from "../../../support/login";
import { card, login, loginCustomer, shipAddress } from "../../support/api";
import { Given, Then, When } from "./fixtures";

const watchedSku = "BTH-10214";

Given("they are watching a product that is out of stock", async function () {
  const sku = watchedSku;
  this.sku = sku;
  const who = playwrightCustomer();
  const productResponse = await this.request.get(stockAlertEndpoints.product(sku));
  expect(productResponse.status()).toBe(200);
  const item = ((await productResponse.json()).product ?? {}) as {
    name: string;
    available: number;
  };
  expect(typeof item.available).toBe("number");
  this.productName = item.name;

  if (item.available > 0) {
    expect(
      (
        await this.request.put(stockAlertEndpoints.cartItems, {
          data: { sku, quantity: item.available },
        })
      ).status(),
    ).toBe(200);
    const checkout = await this.request.post(stockAlertEndpoints.checkout, {
      data: { ...shipAddress(who.name), card: card(), saveCard: false },
    });
    expect(checkout.status()).toBe(201);
    expect((await checkout.json()).order.status).toBe("paid");
  }

  const alert = await this.request.post(stockAlertEndpoints.alerts, { data: { sku } });
  expect(alert.status()).toBe(201);
  const alertBody = await alert.json();
  expect(Object.keys(alertBody).sort()).toEqual([...stockAlertBodyKeys].sort());
  expect(alertBody).toMatchObject({ sku, ...stockAlertWaiting });
});

When("staff receives that product", async function () {
  await login(this.request, seedUsers.staff.email, seedPassword);
  const received = await this.request.post(stockAlertEndpoints.receive(this.sku), {
    data: { quantity: 1 },
  });
  expect(received.status()).toBe(200);
  const receivedBody = await received.json();
  expect(Object.keys(receivedBody).sort()).toEqual([...receiveBodyKeys].sort());
  expect(receivedBody).toMatchObject({ sku: this.sku, received: 1 });
  expect(receivedBody.available).toBeGreaterThan(0);
  expect(receivedBody.notified).toBeGreaterThan(0);
});

Then("the customer is notified that it is back in stock", async function () {
  await loginCustomer(this.request);
  const inbox = await this.request.get(stockAlertEndpoints.notifications);
  expect(inbox.status()).toBe(200);
  const inboxBody = await inbox.json();
  expect(Object.keys(inboxBody).sort()).toEqual([...notificationsBodyKeys]);
  const notice = (inboxBody.notifications as Record<string, unknown>[]).find(
    (row) => row.sku === this.sku,
  );
  expect(notice).toBeTruthy();
  expect(Object.keys(notice!).sort()).toEqual([...noticeKeys].sort());
  expect(notice!.id).toEqual(expect.any(String));
  expect(String(notice!.id).length).toBeGreaterThan(0);
  expect(notice!.createdAt).toEqual(expect.any(String));
  expect(notice).toMatchObject(backInStockNotice(this.productName, this.sku));
});
