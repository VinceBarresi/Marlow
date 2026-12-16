import { Before, Given } from "@badeball/cypress-cucumber-preprocessor";
import { loginAsCustomer } from "../../../support/login";
import { resetState, state } from "../../support/state";

Before(resetState);

Given("a customer is signed in", () => {
  const who = loginAsCustomer("e2e");
  state.email = who.email;
});

Given("a product is available", () => {
  cy.request("GET", "/api/products").then((response) => {
    const product = (response.body.products as { sku: string; available: number }[]).find(
      (row) => row.available > 0,
    );
    expect(product, "in-stock product").to.not.equal(undefined);
    state.sku = product!.sku;
  });
});

Given("they have a product in the cart", () => {
  cy.request("GET", "/api/products").then((response) => {
    const product = (response.body.products as { sku: string; available: number }[]).find(
      (row) => row.available > 0,
    );
    expect(product, "in-stock product").to.not.equal(undefined);
    state.sku = product!.sku;
    cy.request("PUT", "/api/cart/items", { sku: state.sku, quantity: 1 });
  });
});
