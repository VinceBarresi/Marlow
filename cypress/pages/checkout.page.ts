export const checkoutPage = {
  visit() {
    cy.intercept("GET", "/api/addresses").as("checkoutAddresses");
    cy.visit("/checkout");
    cy.wait("@checkoutAddresses");
    cy.get('[data-testid="checkout-form"]').should("be.visible");
  },
  fillGiftMessage(message: string) {
    cy.get('[data-testid="gift-message"]')
      .scrollIntoView()
      .should("be.visible")
      .clear()
      .type(message);
  },
  submit() {
    cy.get('[data-testid="checkout-submit"]').click();
  },
};
