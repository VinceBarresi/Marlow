import { loginAsCustomer } from "../../support/login";

describe("shop", () => {
  it("signs in through the API and opens the shop", () => {
    const who = loginAsCustomer("e2e");

    cy.visit("/");

    cy.location("pathname").should("eq", "/");
    cy.get("[data-testid=nav-user]", { timeout: 20000 }).should("contain", who.email);
    cy.get("[data-testid=shop-title]", { timeout: 20000 }).should("have.text", "Shop");
  });
});
