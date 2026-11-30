export const checkoutPage = {
  visit() {
    cy.visit("/checkout");
  },
  fillGiftMessage(message: string) {
    cy.get('[data-testid="gift-message"]').clear().type(message);
  },
  submit() {
    cy.get('[data-testid="checkout-submit"]').click();
  },
};
