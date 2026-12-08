import { loginAsCustomer } from "../../../support/login";
import { Given } from "./fixtures";

Given("a customer is signed in", async function () {
  const who = await loginAsCustomer(this.page);
  this.email = who.email;
});

Given("a product is available", async function () {
  const products = await this.page.request.get("/api/products");
  this.sku = ((await products.json()).products as { sku: string; available: number }[]).find(
    (row) => row.available > 0,
  )!.sku;
});

Given("they have a product in the cart", async function () {
  const products = await this.page.request.get("/api/products");
  const sku = ((await products.json()).products as { sku: string; available: number }[]).find(
    (row) => row.available > 0,
  )!.sku;
  this.sku = sku;
  await this.page.request.put("/api/cart/items", { data: { sku, quantity: 1 } });
});
