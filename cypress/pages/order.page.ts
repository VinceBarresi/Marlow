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
  expectCanDownload() {
    cy.get('[data-testid="order-download-receipt"]')
      .should("have.attr", "href")
      .then((href) => {
        expect(String(href)).to.include("/receipt");
        cy.request({ url: String(href), encoding: "binary" }).then((receipt) => {
          expect(receipt.status).to.eq(200);
          expect(String(receipt.headers["content-disposition"])).to.match(/attachment/);
        });
      });
  },
};
