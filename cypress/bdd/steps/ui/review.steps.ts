import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { reviewEndpoints } from "../../../fixtures/endpoints/reviewEndpoints";
import { reviewRequestModel } from "../../../fixtures/models/reviewModel";
import { Product } from "../../../pages/product.page";
import { state } from "../../support/state";

const reviewedSku = "BED-10331";

Given("a product is ready for a review", () => {
  state.sku = reviewedSku;
  cy.intercept("POST", reviewEndpoints.list(reviewedSku), (req) => {
    expect(req.body).to.deep.equal(reviewRequestModel);
    req.reply({
      statusCode: 201,
      body: {
        review: { id: "rev-stub", ...reviewRequestModel, hidden: false },
      },
    });
  }).as("postReview");
});

When("they post a review of that product", () => {
  Product.visit(state.sku);
  cy.get(Product.name).should("be.visible");
  Product.postReview(String(reviewRequestModel.rating), reviewRequestModel.body);
  cy.wait("@postReview");
});

Then("they see that the review was posted", () => {
  Product.expectPosted();
  cy.location("pathname").should("eq", `/products/${state.sku}`);
});
