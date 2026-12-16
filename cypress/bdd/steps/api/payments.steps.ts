import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { cypressCustomer } from "../../../support/login";
import { card, shipAddress } from "../../support/api";
import { state } from "../../support/state";

When("they pay with a valid card", () => {
  const who = cypressCustomer("api");
  cy.request("POST", "/api/checkout", {
    ...shipAddress(who.name),
    card: card(),
    saveCard: false,
  }).then((response) => {
    state.last = response;
  });
});

Then("the order is paid", () => {
  expect(state.last?.status).to.eq(201);
  const order = state.last?.body.order as { number: string; status: string };
  expect(order.number).to.match(/^MRW-/);
  expect(order.status).to.eq("paid");
});

When("they pay with a declined card", () => {
  const who = cypressCustomer("api");
  cy.request({
    method: "POST",
    url: "/api/checkout",
    body: {
      ...shipAddress(who.name),
      card: card("4000000000000002"),
    },
    failOnStatusCode: false,
  }).then((response) => {
    state.last = response;
  });
});

Then("the payment is declined", () => {
  expect(state.last?.status).to.eq(402);
  expect(state.last?.body).to.have.property("error");
  expect(state.last?.body.declineCode).to.eq("card_declined");
});

When("they save a card", () => {
  cy.request("POST", "/api/payment-methods", { card: card() }).then((created) => {
    expect(created.status).to.eq(201);
    const paymentMethod = created.body.paymentMethod as {
      id: string;
      card: { brand: string; last4: string };
    };
    expect(paymentMethod.id).to.match(/^pm_/);
    expect(paymentMethod.card).to.include({ brand: "visa", last4: "4242" });
    expect(paymentMethod.card).to.not.have.property("number");
    expect(paymentMethod.card).to.not.have.property("cvc");
    state.paymentMethodId = paymentMethod.id;
  });
});

Then("that card is saved and they can remove it", () => {
  cy.request("GET", "/api/payment-methods").then((list) => {
    expect(list.status).to.eq(200);
    const ids = (list.body.paymentMethods as { id: string }[]).map((row) => row.id);
    expect(ids).to.include(state.paymentMethodId);
    cy.request("DELETE", `/api/payment-methods/${encodeURIComponent(state.paymentMethodId)}`).then(
      (deleted) => {
        expect(deleted.status).to.eq(200);
        expect(deleted.body).to.include({ id: state.paymentMethodId, deleted: true });
      },
    );
  });
});

When("someone who is not signed in asks for saved cards", () => {
  cy.clearCookies();
  cy.request({ url: "/api/payment-methods", failOnStatusCode: false }).then((response) => {
    state.last = response;
  });
});

Then("saved cards are refused", () => {
  expect(state.last?.status).to.eq(401);
  expect(state.last?.body).to.have.property("error");
});
