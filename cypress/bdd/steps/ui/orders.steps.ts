import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { Orders } from "../../../pages/orders";

Given("they have no orders", () => {
  cy.intercept("GET", "/api/orders*", {
    statusCode: 200,
    body: { orders: [], total: 0 },
  }).as("emptyOrders");
});

When("they view their orders", () => {
  Orders.visit();
  cy.wait("@emptyOrders");
});

Then("they see that they have no orders", () => {
  cy.get(Orders.title, { timeout: 20000 }).should("have.text", "Your orders");
  cy.get(Orders.count).should("have.text", "0 orders");
  cy.get(Orders.empty).should("have.text", "You have no orders yet.");
  cy.location("pathname").should("match", /\/orders/);
});
