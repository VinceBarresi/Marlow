export const accountPage = {
  visit() {
    cy.visit("/account");
    cy.location("pathname").should("eq", "/account");
    cy.get("[data-testid=account-notifications-title]").should("have.text", "Notices");
  },

  expectNotice(text: string) {
    cy.get("[data-testid=account-notifications-list]")
      .should("be.visible")
      .and("contain.text", text);
  },
};
