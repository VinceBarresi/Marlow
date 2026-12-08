import { expect, type APIRequestContext } from "@playwright/test";
import { seedPassword, seedUsers, withPassword } from "../../../fixtures/seedUsers";
import { playwrightCustomer } from "../../support/login";

export function card(number = "4242424242424242") {
  return {
    number,
    expMonth: 12,
    expYear: new Date().getFullYear() + 2,
    cvc: "123",
  };
}

export function shipAddress(name: string) {
  return {
    fulfillment: "ship" as const,
    shipName: name,
    shipLine1: "100 Congress Ave",
    shipCity: "Austin",
    shipRegion: "TX",
    shipPostalCode: "78701",
  };
}

export async function login(request: APIRequestContext, email: string, password = seedPassword) {
  expect((await request.post("/api/login", { data: { email, password } })).status()).toBe(200);
}

export async function loginCustomer(request: APIRequestContext) {
  const who = playwrightCustomer();
  await login(request, who.email, who.password);
  return who;
}

export async function loginStaff(request: APIRequestContext) {
  const staff = withPassword(seedUsers.staff);
  await login(request, staff.email, staff.password);
  return staff;
}

export async function inStockSku(request: APIRequestContext) {
  const products = await request.get("/api/products");
  expect(products.status()).toBe(200);
  const product = ((await products.json()).products as { sku: string; available: number }[]).find(
    (row) => row.available > 0,
  );
  expect(product).toBeTruthy();
  return product!.sku;
}
