export const shopPage = {
  visit() {
    cy.intercept("GET", /\/api\/products\?/).as("shopProducts");
    cy.visit("/");
    cy.wait("@shopProducts");
    cy.get('[data-testid="shop-title"]').should("be.visible");
  },
  expectSaleBanner(label: string) {
    cy.get('[data-testid="sale-banner"]').should("be.visible");
    cy.get('[data-testid="sale-label"]').should("have.text", label);
    cy.get('[data-testid="sale-countdown"]').should("be.visible");
  },
};
