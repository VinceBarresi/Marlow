import { expect } from "@playwright/test";
import { playwrightCustomer } from "../../../support/login";
import { card, shipAddress } from "../../support/api";
import { Then, When } from "./fixtures";

When("they check out with the gift message {string}", async function (message: string) {
  const who = playwrightCustomer();
  const checkout = await this.request.post("/api/checkout", {
    data: {
      ...shipAddress(who.name),
      giftMessage: message,
      card: card(),
      saveCard: false,
    },
  });
  expect(checkout.status()).toBe(201);
  this.orderNumber = (await checkout.json()).order.number as string;
});

Then("the order keeps the gift message {string}", async function (message: string) {
  const detail = await this.request.get(`/api/orders/${this.orderNumber}`);
  expect((await detail.json()).order.giftMessage).toBe(message);
});

Then("the receipt includes the gift message {string}", async function (message: string) {
  const receipt = await this.request.get(`/api/orders/${this.orderNumber}/receipt`);
  expect(receipt.status()).toBe(200);
  expect(receipt.headers()["content-disposition"]).toMatch(/attachment/);
  expect(await receipt.text()).toMatch(new RegExp(`Gift message: ${message}`));
});
