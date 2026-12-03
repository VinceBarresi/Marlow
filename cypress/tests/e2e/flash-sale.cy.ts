import { shopPage } from "../../pages/shop.page";
import { loginAsCustomer } from "../../support/login";

describe("flash sale e2e", () => {
  it("shows the sale banner when active", () => {
    loginAsCustomer();
    cy.intercept("GET", "/api/sale").as("sale");
    shopPage.visit();
    cy.wait("@sale");
    shopPage.expectSaleBanner("Weekend flash sale");
  });
});
