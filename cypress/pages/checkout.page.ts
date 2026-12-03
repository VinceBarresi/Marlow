export const checkoutPage = {
  visit() {
    cy.visit("/checkout");
    cy.get('[data-testid="checkout-form"]', { timeout: 20000 }).should("be.visible");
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
