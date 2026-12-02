import { expect, test } from "@playwright/test";
import { reviewEndpoints } from "../../../cypress/fixtures/endpoints/reviewEndpoints";
import { reviewRequestModel } from "../../../cypress/fixtures/models/reviewModel";
import { ProductPage } from "../../pages/product.page";
import { loginAsCustomer } from "../../support/login";

const sku = "BED-10331";

test("sends the rating and review text", async ({ page }) => {
  await loginAsCustomer(page);

  await page.route(`**${reviewEndpoints.list(sku)}`, async (route) => {
    if (route.request().method() !== "POST") {
      await route.continue();
      return;
    }
    expect(route.request().postDataJSON()).toEqual(reviewRequestModel);
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        review: { id: "rev-stub", ...reviewRequestModel, hidden: false },
      }),
    });
  });

  const product = new ProductPage(page);
  await product.goto(sku);
  await product.postReview(String(reviewRequestModel.rating), reviewRequestModel.body);
  await product.expectPosted();
  await expect(page).toHaveURL(new RegExp(`/products/${sku}$`));
});
