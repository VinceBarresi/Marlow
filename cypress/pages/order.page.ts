export const orderPage = {
  visit(number: string) {
    cy.intercept("GET", `/api/orders/${number}`).as("orderDetail");
    cy.visit(`/orders/${number}`);
    cy.wait("@orderDetail");
  },
  expectGiftMessage(message: string) {
    cy.get('[data-testid="order-gift-message"]').should("contain.text", message);
  },
  downloadReceipt() {
    cy.get('[data-testid="order-download-receipt"]').click();
  },
};
