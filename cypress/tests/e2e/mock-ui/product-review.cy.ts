import { reviewRequestModel } from "../../../fixtures/models/reviewModel";
import { Product } from "../../../pages/product.page";
import { loginAsCustomer } from "../../../support/login";

const sku = "BED-10331";

describe("product review (mock UI)", () => {
  it("sends the rating and review text", () => {
    loginAsCustomer();

    cy.intercept("POST", "/api/products/*/reviews", {
      statusCode: 201,
      body: {
        review: {
          id: "rev-stub",
          ...reviewRequestModel,
          hidden: false,
        },
      },
    }).as("postReview");

    Product.visit(sku);
    cy.get(Product.name).should("be.visible");
    Product.postReview(String(reviewRequestModel.rating), reviewRequestModel.body);

    cy.wait("@postReview").its("request.body").should("deep.equal", reviewRequestModel);
    Product.expectPosted();
  });
});
