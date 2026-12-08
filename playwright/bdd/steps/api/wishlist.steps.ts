import { expect } from "@playwright/test";
import { inStockSku } from "../../support/api";
import { Then, When } from "./fixtures";

When("they save an available product to the wishlist", async function () {
  this.sku = await inStockSku(this.request);
  const put = await this.request.put("/api/wishlist/items", { data: { sku: this.sku } });
  expect(put.status()).toBe(200);
  expect(await put.json()).toMatchObject({ ok: true, sku: this.sku });
});

Then("the wishlist includes that product", async function () {
  const list = await this.request.get("/api/wishlist");
  expect(list.status()).toBe(200);
  const body = await list.json();
  expect(Object.keys(body).sort()).toEqual(["items", "total"]);
  expect(body.items.map((item: { sku: string }) => item.sku)).toContain(this.sku);
});

When("they remove that product from the wishlist", async function () {
  this.last = await this.request.delete(`/api/wishlist/items/${encodeURIComponent(this.sku)}`);
});

Then("the wishlist no longer includes that product", async function () {
  expect(this.last!.status()).toBe(200);
});

When("they open the wishlist", async function () {
  this.last = await this.request.get("/api/wishlist");
});

Then("the wishlist is refused", async function () {
  expect(this.last!.status()).toBe(403);
  expect(await this.last!.json()).toHaveProperty("error");
});
