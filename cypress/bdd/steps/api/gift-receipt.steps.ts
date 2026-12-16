import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { cypressCustomer } from "../../../support/login";
import { card, shipAddress } from "../../support/api";
import { state } from "../../support/state";

When("they check out with the gift message {string}", (message: string) => {
  const who = cypressCustomer("api");
  cy.request("POST", "/api/checkout", {
    ...shipAddress(who.name),
    giftMessage: message,
    card: card(),
    saveCard: false,
  }).then((checkout) => {
    expect(checkout.status).to.eq(201);
    state.orderNumber = (checkout.body.order as { number: string }).number;
  });
});

Then("the order keeps the gift message {string}", (message: string) => {
  cy.request("GET", `/api/orders/${state.orderNumber}`).then((detail) => {
    expect((detail.body.order as { giftMessage: string }).giftMessage).to.eq(message);
  });
});

Then("the receipt includes the gift message {string}", (message: string) => {
  cy.request("GET", `/api/orders/${state.orderNumber}/receipt`).then((receipt) => {
    expect(receipt.status).to.eq(200);
    expect(String(receipt.headers["content-disposition"])).to.match(/attachment/);
    expect(String(receipt.body)).to.include(`Gift message: ${message}`);
  });
});
