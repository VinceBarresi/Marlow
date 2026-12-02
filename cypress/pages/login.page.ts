export const loginPage = {
  visit() {
    cy.visit("/login");
    cy.location("pathname").should("eq", "/login");
    cy.get("[data-testid=login-title]").should("be.visible");
  },

  signIn(email: string, password: string) {
    cy.get("[data-testid=login-email]").clear().type(email);
    cy.get("[data-testid=login-password]").clear().type(password);
    cy.get("[data-testid=login-submit]").click();
    cy.location("pathname").should("eq", "/");
  },
};
