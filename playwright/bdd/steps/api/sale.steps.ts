import { expect } from "@playwright/test";
import { Then, When } from "./fixtures";

When("they look up the current sale", async function () {
  this.last = await this.request.get("/api/sale");
});

Then("they see whether the sale is active, when it ends, and what it is called", async function () {
  expect(this.last!.status()).toBe(200);
  const body = await this.last!.json();
  expect(Object.keys(body).sort()).toEqual(["active", "endsAt", "label"]);
  expect(typeof body.active).toBe("boolean");
  expect(body.endsAt).toMatch(/\d{4}-\d{2}-\d{2}/);
  expect(typeof body.label).toBe("string");
  expect(Number.isNaN(Date.parse(body.endsAt))).toBe(false);
});
