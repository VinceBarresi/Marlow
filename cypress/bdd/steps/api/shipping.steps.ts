import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { seedUsers } from "../../../../fixtures/seedUsers";
import { cypressCustomer } from "../../../support/login";
import { card, inStockSku, login, shipAddress } from "../../support/api";
import { state } from "../../support/state";

Given("a customer has a shipped order", () => {
  const who = cypressCustomer("api");
  login(who.email, who.password);
  inStockSku().then((sku) => {
    cy.request("PUT", "/api/cart/items", { sku, quantity: 1 }).its("status").should("eq", 200);
    cy.request("POST", "/api/checkout", {
      ...shipAddress(who.name),
      card: card(),
      saveCard: false,
    }).then((checkout) => {
      expect(checkout.status).to.eq(201);
      state.orderNumber = (checkout.body.order as { number: string }).number;
      login(seedUsers.staff.email);
      cy.request("POST", `/api/orders/${state.orderNumber}/pick`).its("status").should("eq", 200);
      cy.request("POST", `/api/orders/${state.orderNumber}/ship`, {
        carrier: "FedEx",
        service: "Ground",
      }).then((ship) => {
        expect(ship.status).to.eq(200);
        expect(ship.body.trackingNumber).to.be.a("string").and.not.equal("");
        state.trackingNumber = ship.body.trackingNumber as string;
      });
    });
  });
});

When("they track that shipment", () => {
  const who = cypressCustomer("api");
  login(who.email, who.password);
  cy.request("POST", "/api/shipping/access-token").then((tokenResponse) => {
    expect(tokenResponse.status).to.eq(200);
    expect(Object.keys(tokenResponse.body).sort()).to.deep.equal([
      "accessToken",
      "expiresIn",
      "tokenType",
    ]);
    expect(tokenResponse.body.tokenType).to.eq("bearer");
    expect(tokenResponse.body.accessToken).to.be.a("string").and.not.equal("");
    state.accessToken = tokenResponse.body.accessToken as string;
    cy.clearCookies();
    cy.request({
      method: "GET",
      url: `/api/tracking/${encodeURIComponent(state.trackingNumber)}`,
      headers: { Authorization: `Bearer ${state.accessToken}` },
    }).then((response) => {
      state.last = response;
    });
  });
});

Then("they see the shipment is in transit", () => {
  expect(state.last?.status).to.eq(200);
  const tracking = state.last?.body.tracking as {
    trackingNumber: string;
    carrier: string;
    status: string;
    scans: unknown[];
  };
  expect(tracking).to.include({
    trackingNumber: state.trackingNumber,
    carrier: "FedEx",
    status: "in_transit",
  });
  expect(tracking.scans).to.have.length.greaterThan(0);
});

When("someone who is not signed in asks to track a shipment", () => {
  cy.clearCookies();
  cy.request({
    method: "GET",
    url: "/api/tracking/DOESNOTEXIST",
    failOnStatusCode: false,
  }).then((response) => {
    state.last = response;
  });
});

Then("tracking is refused", () => {
  expect(state.last?.status).to.eq(401);
  expect(state.last?.body).to.have.property("error");
});
