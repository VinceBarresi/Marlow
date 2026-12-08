import { test as base, createBdd } from "playwright-bdd";
import type { APIRequestContext, APIResponse, PlaywrightWorkerArgs } from "@playwright/test";

type Playwright = PlaywrightWorkerArgs["playwright"];

export class ApiWorld {
  sku = "";
  orderNumber = "";
  reviewId = "";
  paymentMethodId = "";
  trackingNumber = "";
  accessToken = "";
  productName = "";
  anon?: APIRequestContext;
  last?: APIResponse;

  constructor(
    public readonly request: APIRequestContext,
    public readonly playwright: Playwright,
    public readonly baseURL: string | undefined,
  ) {}
}

export const test = base.extend<{ world: ApiWorld }>({
  world: async ({ request, playwright, baseURL }, use) => {
    const world = new ApiWorld(request, playwright, baseURL);
    await use(world);
    await world.anon?.dispose();
  },
});

export const { Given, When, Then } = createBdd(test, { worldFixture: "world" });
