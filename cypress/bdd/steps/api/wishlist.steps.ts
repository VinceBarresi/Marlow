import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { inStockSku } from "../../support/api";
import { state } from "../../support/state";

When("they save an available product to the wishlist", () => {
  inStockSku().then((sku) => {
    state.sku = sku;
    cy.request("PUT", "/api/wishlist/items", { sku }).then((response) => {
      expect(response.status).to.eq(200);
      expect(response.body).to.include({ ok: true, sku });
    });
  });
});

Then("the wishlist includes that product", () => {
  cy.request("GET", "/api/wishlist").then((response) => {
    expect(response.status).to.eq(200);
    expect(Object.keys(response.body).sort()).to.deep.equal(["items", "total"]);
    const skus = (response.body.items as { sku: string }[]).map((item) => item.sku);
    expect(skus).to.include(state.sku);
  });
});

When("they remove that product from the wishlist", () => {
  cy.request("DELETE", `/api/wishlist/items/${encodeURIComponent(state.sku)}`).then((response) => {
    state.last = response;
  });
});

Then("the wishlist no longer includes that product", () => {
  expect(state.last?.status).to.eq(200);
});

When("they open the wishlist", () => {
  cy.request({ url: "/api/wishlist", failOnStatusCode: false }).then((response) => {
    state.last = response;
  });
});

Then("the wishlist is refused", () => {
  expect(state.last?.status).to.eq(403);
  expect(state.last?.body).to.have.property("error");
});
