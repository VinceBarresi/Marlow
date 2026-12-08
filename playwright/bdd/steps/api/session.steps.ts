import { expect } from "@playwright/test";
import { inStockSku, loginCustomer, loginStaff } from "../../support/api";
import { Given } from "./fixtures";

Given("a customer is signed in", async function () {
  await loginCustomer(this.request);
});

Given("a staff member is signed in", async function () {
  await loginStaff(this.request);
});

Given("they have a product in the cart", async function () {
  this.sku = await inStockSku(this.request);
  expect(
    (await this.request.put("/api/cart/items", { data: { sku: this.sku, quantity: 1 } })).status(),
  ).toBe(200);
});
