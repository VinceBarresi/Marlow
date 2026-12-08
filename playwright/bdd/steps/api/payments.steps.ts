import { expect } from "@playwright/test";
import { playwrightCustomer } from "../../../support/login";
import { card, shipAddress } from "../../support/api";
import { Then, When } from "./fixtures";

When("they pay with a valid card", async function () {
  const who = playwrightCustomer();
  this.last = await this.request.post("/api/checkout", {
    data: {
      ...shipAddress(who.name),
      card: card(),
      saveCard: false,
    },
  });
});

Then("the order is paid", async function () {
  expect(this.last!.status()).toBe(201);
  const body = await this.last!.json();
  expect(body.order.number).toMatch(/^MRW-/);
  expect(body.order.status).toBe("paid");
});

When("they pay with a declined card", async function () {
  const who = playwrightCustomer();
  this.last = await this.request.post("/api/checkout", {
    data: {
      ...shipAddress(who.name),
      card: card("4000000000000002"),
    },
  });
});

Then("the payment is declined", async function () {
  expect(this.last!.status()).toBe(402);
  const body = await this.last!.json();
  expect(body).toHaveProperty("error");
  expect(body.declineCode).toBe("card_declined");
});

When("they save a card", async function () {
  const created = await this.request.post("/api/payment-methods", {
    data: { card: card() },
  });
  expect(created.status()).toBe(201);
  const createdBody = await created.json();
  expect(createdBody.paymentMethod.id).toMatch(/^pm_/);
  expect(createdBody.paymentMethod.card).toMatchObject({ brand: "visa", last4: "4242" });
  expect(createdBody.paymentMethod.card).not.toHaveProperty("number");
  expect(createdBody.paymentMethod.card).not.toHaveProperty("cvc");
  this.paymentMethodId = createdBody.paymentMethod.id as string;
});

Then("that card is saved and they can remove it", async function () {
  const list = await this.request.get("/api/payment-methods");
  expect(list.status()).toBe(200);
  const listBody = await list.json();
  expect(listBody.paymentMethods.map((row: { id: string }) => row.id)).toContain(
    this.paymentMethodId,
  );
  const deleted = await this.request.delete(
    `/api/payment-methods/${encodeURIComponent(this.paymentMethodId)}`,
  );
  expect(deleted.status()).toBe(200);
  expect(await deleted.json()).toMatchObject({ id: this.paymentMethodId, deleted: true });
});

When("someone who is not signed in asks for saved cards", async function () {
  const anon = await this.playwright.request.newContext({ baseURL: this.baseURL });
  this.anon = anon;
  this.last = await anon.get("/api/payment-methods");
});

Then("saved cards are refused", async function () {
  expect(this.last!.status()).toBe(401);
  expect(await this.last!.json()).toHaveProperty("error");
});
