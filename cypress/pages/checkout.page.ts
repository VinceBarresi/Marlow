export const checkoutPage = {
  visit() {
    cy.visit("/checkout");
    cy.get('[data-testid="checkout-title"]').should("be.visible");
  },
  fillGiftMessage(message: string) {
    cy.get('[data-testid="gift-message"]').clear().type(message);
  },
  submit() {
    cy.get('[data-testid="checkout-submit"]').click();
  },
};
