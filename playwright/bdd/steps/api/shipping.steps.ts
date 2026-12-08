import { expect } from "@playwright/test";
import { playwrightCustomer } from "../../../support/login";
import { card, inStockSku, login, loginCustomer, loginStaff, shipAddress } from "../../support/api";
import { Given, Then, When } from "./fixtures";

Given("a customer has a shipped order", async function () {
  const who = await loginCustomer(this.request);
  const sku = await inStockSku(this.request);
  expect((await this.request.put("/api/cart/items", { data: { sku, quantity: 1 } })).status()).toBe(
    200,
  );
  const checkout = await this.request.post("/api/checkout", {
    data: { ...shipAddress(who.name), card: card(), saveCard: false },
  });
  expect(checkout.status()).toBe(201);
  this.orderNumber = (await checkout.json()).order.number as string;

  await loginStaff(this.request);
  expect((await this.request.post(`/api/orders/${this.orderNumber}/pick`)).status()).toBe(200);
  const ship = await this.request.post(`/api/orders/${this.orderNumber}/ship`, {
    data: { carrier: "FedEx", service: "Ground" },
  });
  expect(ship.status()).toBe(200);
  const shipBody = await ship.json();
  expect(shipBody.trackingNumber).toEqual(expect.any(String));
  expect(shipBody.trackingNumber).not.toEqual("");
  this.trackingNumber = shipBody.trackingNumber as string;
});

When("they track that shipment", async function () {
  const who = playwrightCustomer();
  await login(this.request, who.email, who.password);
  const tokenResponse = await this.request.post("/api/shipping/access-token");
  expect(tokenResponse.status()).toBe(200);
  const tokenBody = await tokenResponse.json();
  expect(Object.keys(tokenBody).sort()).toEqual(["accessToken", "expiresIn", "tokenType"]);
  expect(tokenBody.tokenType).toBe("bearer");
  expect(tokenBody.accessToken).toEqual(expect.any(String));
  expect(tokenBody.accessToken).not.toEqual("");
  this.accessToken = tokenBody.accessToken as string;

  const anon = await this.playwright.request.newContext({ baseURL: this.baseURL });
  this.anon = anon;
  this.last = await anon.get(`/api/tracking/${encodeURIComponent(this.trackingNumber)}`, {
    headers: { Authorization: `Bearer ${this.accessToken}` },
  });
});

Then("they see the shipment is in transit", async function () {
  expect(this.last!.status()).toBe(200);
  const trackBody = await this.last!.json();
  expect(trackBody.tracking).toMatchObject({
    trackingNumber: this.trackingNumber,
    carrier: "FedEx",
    status: "in_transit",
  });
  expect(trackBody.tracking.scans.length).toBeGreaterThan(0);
});

When("someone who is not signed in asks to track a shipment", async function () {
  const anon = await this.playwright.request.newContext({ baseURL: this.baseURL });
  this.anon = anon;
  this.last = await anon.get("/api/tracking/DOESNOTEXIST");
});

Then("tracking is refused", async function () {
  expect(this.last!.status()).toBe(401);
  expect(await this.last!.json()).toHaveProperty("error");
});
