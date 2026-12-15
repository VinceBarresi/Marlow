import { Before, Given } from "@badeball/cypress-cucumber-preprocessor";
import { seedUsers, withPassword } from "../../../../fixtures/seedUsers";
import { loginAsCustomer } from "../../../support/login";
import { inStockSku, login } from "../../support/api";
import { resetState, state } from "../../support/state";

Before(resetState);

Given("a customer is signed in", () => {
  loginAsCustomer("api");
});

Given("a staff member is signed in", () => {
  const staff = withPassword(seedUsers.staff);
  login(staff.email, staff.password);
});

Given("they have a product in the cart", () => {
  inStockSku().then((sku) => {
    state.sku = sku;
    cy.request("PUT", "/api/cart/items", { sku, quantity: 1 }).its("status").should("eq", 200);
  });
});
