import { expect } from "@playwright/test";
import { OrdersPage } from "../../../pages/orders.page";
import { Given, Then, When } from "./fixtures";

Given("they have no orders", async function () {
  await this.page.route("**/api/orders**", async (route) => {
    if (route.request().method() !== "GET") {
      await route.continue();
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ orders: [], total: 0 }),
    });
  });
});

When("they view their orders", async function () {
  await new OrdersPage(this.page).goto();
});

Then("they see that they have no orders", async function () {
  await new OrdersPage(this.page).expectEmpty();
  await expect(this.page).toHaveURL(/\/orders/);
});
