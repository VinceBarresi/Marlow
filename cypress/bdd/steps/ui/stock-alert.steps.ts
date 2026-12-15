import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { seedPassword, seedUsers } from "../../../../fixtures/seedUsers";
import { stockAlertEndpoints } from "../../../fixtures/endpoints/stockAlertEndpoints";
import { accountPage } from "../../../pages/account.page";
import { loginPage } from "../../../pages/login.page";
import { cypressCustomer } from "../../../support/login";
import { card, shipAddress } from "../../support/api";
import { state } from "../../support/state";

const watchedSku = "BTH-10182";

function finishNotice(name: string): Cypress.Chainable<string> {
  return cy.request("POST", stockAlertEndpoints.alerts, { sku: watchedSku }).then((alert) => {
    expect(alert.status).to.eq(201);
    return cy
      .request("POST", "/api/login", { email: seedUsers.staff.email, password: seedPassword })
      .then(() =>
        cy
          .request("POST", stockAlertEndpoints.receive(watchedSku), { quantity: 1 })
          .then((received) => {
            expect(received.status).to.eq(200);
            expect(received.body.notified).to.be.greaterThan(0);
            return cy.clearCookies().then(() => name);
          }),
      );
  });
}

function prepareNotice(shipName: string): Cypress.Chainable<string> {
  return cy.request("GET", stockAlertEndpoints.product(watchedSku)).then((product) => {
    expect(product.status).to.eq(200);
    const item = product.body.product as { name: string; available: number };
    if (item.available <= 0) return finishNotice(item.name);
    return cy
      .request("PUT", stockAlertEndpoints.cartItems, { sku: watchedSku, quantity: item.available })
      .then((updated) => {
        expect(updated.status).to.eq(200);
        return cy
          .request("POST", stockAlertEndpoints.checkout, {
            ...shipAddress(shipName),
            card: card(),
            saveCard: false,
          })
          .then((checkout) => {
            expect(checkout.status).to.eq(201);
            return finishNotice(item.name);
          });
      });
  });
}

Given("a customer has a back-in-stock notice", () => {
  const who = cypressCustomer("e2e");
  cy.request("POST", "/api/login", { email: who.email, password: who.password });
  prepareNotice(who.name).then((productName) => {
    state.productName = productName;
  });
});

When("they sign in", () => {
  const who = cypressCustomer("e2e");
  loginPage.visit();
  loginPage.signIn(who.email, who.password);
});

Then("they see that notice", () => {
  accountPage.visit();
  accountPage.expectNotice(`${state.productName} is back in stock`);
});
