import { test as base, createBdd } from "playwright-bdd";
import type { APIRequestContext, Page } from "@playwright/test";

export class World {
  email = "";
  sku = "";
  productName = "";
  orderNumber = "";

  constructor(
    public readonly page: Page,
    public readonly request: APIRequestContext,
  ) {}
}

export const test = base.extend<{ world: World }>({
  world: async ({ page, request }, use) => {
    await use(new World(page, request));
  },
});

export const { Given, When, Then } = createBdd(test, { worldFixture: "world" });
