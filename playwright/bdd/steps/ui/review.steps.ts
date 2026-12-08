import { expect } from "@playwright/test";
import { reviewEndpoints } from "../../../../cypress/fixtures/endpoints/reviewEndpoints";
import { reviewRequestModel } from "../../../../cypress/fixtures/models/reviewModel";
import { ProductPage } from "../../../pages/product.page";
import { Given, Then, When } from "./fixtures";

const reviewedSku = "BED-10331";

Given("a product is ready for a review", async function () {
  this.sku = reviewedSku;
  await this.page.route(`**${reviewEndpoints.list(reviewedSku)}`, async (route) => {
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
});

When("they post a review of that product", async function () {
  const product = new ProductPage(this.page);
  await product.goto(this.sku);
  await product.postReview(String(reviewRequestModel.rating), reviewRequestModel.body);
});

Then("they see that the review was posted", async function () {
  const product = new ProductPage(this.page);
  await product.expectPosted();
  await product.expectOnProduct(this.sku);
});
