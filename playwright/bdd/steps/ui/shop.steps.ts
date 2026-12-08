import { ShopPage } from "../../../pages/shop.page";
import { Given, Then, When } from "./fixtures";

When("they open the shop", async function () {
  await new ShopPage(this.page).goto();
});

Then("they see the shop", async function () {
  const shop = new ShopPage(this.page);
  await shop.expectTitle("Shop");
  await shop.expectHome();
});

Then("the shop shows they are signed in", async function () {
  await new ShopPage(this.page).expectCustomer(this.email);
});

Given("a flash sale labeled {string} is active", async function (label: string) {
  const endsAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  await this.page.route("**/api/sale", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ active: true, endsAt, label }),
    });
  });
});

Then("they see the sale {string}", async function (label: string) {
  await new ShopPage(this.page).expectSaleBanner(label);
});
