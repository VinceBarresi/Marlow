import { seedPassword, seedUsers } from "../../../fixtures/seedUsers";
import { stockAlertEndpoints } from "../../fixtures/endpoints/stockAlertEndpoints";
import { accountPage } from "../../pages/account.page";
import { loginPage } from "../../pages/login.page";
import { cypressCustomer } from "../../support/login";

const sku = "KIT-10065";
const expYear = new Date().getFullYear() + 2;

function prepareNotice(shipName: string): Cypress.Chainable<string> {
  return cy.request("GET", stockAlertEndpoints.product(sku)).then((product) => {
    expect(product.status).to.eq(200);
    const item = product.body.product as { name: string; available: number };
    if (item.available > 0) {
      cy.request("PUT", stockAlertEndpoints.cartItems, { sku, quantity: item.available });
      cy.request("POST", stockAlertEndpoints.checkout, {
        fulfillment: "ship",
        shipName,
        shipLine1: "100 Congress Ave",
        shipCity: "Austin",
        shipRegion: "TX",
        shipPostalCode: "78701",
        card: { number: "4242424242424242", expMonth: 12, expYear, cvc: "123" },
        saveCard: false,
      });
    }
    cy.request("POST", stockAlertEndpoints.alerts, { sku });
    cy.request("POST", "/api/login", { email: seedUsers.staff.email, password: seedPassword });
    cy.request("POST", stockAlertEndpoints.receive(sku), { quantity: 1 });
    cy.clearCookies();
    return cy.wrap(item.name);
  });
}

describe("back-in-stock notice", () => {
  it("shows the API-created notice after signing in", () => {
    const who = cypressCustomer("e2e");
    cy.request("POST", "/api/login", { email: who.email, password: who.password });

    prepareNotice(who.name).then((productName) => {
      loginPage.visit();
      loginPage.signIn(who.email, who.password);
      accountPage.visit();
      accountPage.expectNotice(`${productName} is back in stock`);
    });
  });
});
