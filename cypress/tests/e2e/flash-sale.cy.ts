import { shopPage } from "../../pages/shop.page";
import { loginAsCustomer } from "../../support/login";

describe("flash sale e2e", () => {
  it("shows the sale banner when active", () => {
    loginAsCustomer();
    const endsAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    cy.intercept("GET", "/api/sale", {
      statusCode: 200,
      body: { active: true, endsAt, label: "E2E flash sale" },
    }).as("sale");
    shopPage.visit();
    cy.wait("@sale");
    // Deliberate: the intercepted label is "E2E flash sale".
    shopPage.expectSaleBanner("retired flash sale");
  });
});
