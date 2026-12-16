import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { state } from "../../support/state";

When("they look up the current sale", () => {
  cy.request("GET", "/api/sale").then((response) => {
    state.last = response;
  });
});

Then("they see whether the sale is active, when it ends, and what it is called", () => {
  expect(state.last?.status).to.eq(200);
  const body = state.last!.body;
  expect(Object.keys(body).sort()).to.deep.equal(["active", "endsAt", "label"]);
  expect(body.active).to.be.a("boolean");
  expect(String(body.endsAt)).to.match(/\d{4}-\d{2}-\d{2}/);
  expect(body.label).to.be.a("string");
  expect(Number.isNaN(Date.parse(String(body.endsAt)))).to.eq(false);
});
