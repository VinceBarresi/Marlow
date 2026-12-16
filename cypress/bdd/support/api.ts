import { seedPassword } from "../../../fixtures/seedUsers";

export function card(number = "4242424242424242") {
  return {
    number,
    expMonth: 12,
    expYear: new Date().getFullYear() + 2,
    cvc: "123",
  };
}

export function shipAddress(name: string) {
  return {
    fulfillment: "ship" as const,
    shipName: name,
    shipLine1: "100 Congress Ave",
    shipCity: "Austin",
    shipRegion: "TX",
    shipPostalCode: "78701",
  };
}

export function login(email: string, password = seedPassword) {
  cy.request("POST", "/api/login", { email, password }).its("status").should("eq", 200);
}

export function inStockSku(): Cypress.Chainable<string> {
  return cy.request("GET", "/api/products").then((response) => {
    expect(response.status).to.eq(200);
    const product = (response.body.products as { sku: string; available: number }[]).find(
      (row) => row.available > 0,
    );
    expect(product, "in-stock product").to.not.equal(undefined);
    return product!.sku;
  });
}

export function expectKeys(body: object, keys: readonly string[]) {
  expect(Object.keys(body).sort()).to.deep.equal([...keys].sort());
}
