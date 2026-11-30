import {
  expect,
  request as playwrightRequest,
  type APIRequestContext,
  type Browser,
  type Page,
} from "@playwright/test";

import { seedUsers, withPassword } from "../../fixtures/seedUsers";
import { playwrightCustomer } from "../support/login";

export const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:5173";

/** Runner customer for this Playwright worker (see MARLOW_CUSTOMER_EMAIL). */
export const customer = playwrightCustomer();

export const staff = withPassword(seedUsers.staff);

export async function apiLogin(
  api: APIRequestContext,
  who: { email: string; password: string } = customer,
) {
  const response = await api.post("/api/login", { data: who });
  expect(response.ok()).toBeTruthy();
  return response;
}

export async function newApiContext(who?: { email: string; password: string }) {
  const api = await playwrightRequest.newContext({ baseURL });
  if (who) await apiLogin(api, who);
  return api;
}

export async function loginPage(page: Page, who: { email: string; password: string } = customer) {
  const response = await page.request.post("/api/login", { data: who });
  expect(response.ok()).toBeTruthy();
}

export async function firstInStockSku(api: APIRequestContext) {
  const products = await api.get("/api/products");
  expect(products.ok()).toBeTruthy();
  const body = await products.json();
  const product = (body.products as { sku: string; available: number }[]).find(
    (row) => row.available > 0,
  );
  expect(product).toBeTruthy();
  return product!.sku;
}

export async function withBrowser(browser: Browser, run: (page: Page) => Promise<void>) {
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    await run(page);
  } finally {
    await context.close();
  }
}
