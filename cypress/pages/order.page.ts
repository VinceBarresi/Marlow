export const orderPage = {
  visit(number: string) {
    cy.visit(`/orders/${number}`);
  },
  expectGiftMessage(message: string) {
    cy.get('[data-testid="order-gift-message"]').should("contain.text", message);
  },
  downloadReceipt() {
    cy.get('[data-testid="order-download-receipt"]').click();
  },
};
