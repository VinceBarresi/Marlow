import { expect, type Page } from "@playwright/test";
import { runnerCustomer, seedUsers, withPassword } from "../../fixtures/seedUsers";

/** Customer for this Playwright worker (shard env or local fallback). */
export function playwrightCustomer() {
  return runnerCustomer(seedUsers.playwright1);
}

export async function loginAsCustomer(page: Page) {
  const customer = playwrightCustomer();
  const response = await page.request.post("/api/login", {
    data: { email: customer.email, password: customer.password },
  });
  expect(response.ok()).toBeTruthy();
  return customer;
}

export async function loginAsAdmin(page: Page) {
  const admin = withPassword(seedUsers.admin);
  const response = await page.request.post("/api/login", {
    data: { email: admin.email, password: admin.password },
  });
  expect(response.ok()).toBeTruthy();
}
