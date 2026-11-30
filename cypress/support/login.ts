import { seedUsers, withPassword } from "../../fixtures/seedUsers";

/**
 * Customer for this Cypress suite.
 * Prefer explicit `api` / `e2e` so parallel Docker workers keep separate Redis carts
 * (Cypress 16 no longer supports Cypress.env() for sync reads).
 */
export function cypressCustomer(fallback: "api" | "e2e" = "e2e") {
  return withPassword(fallback === "api" ? seedUsers.cypressApi : seedUsers.cypressE2e);
}

export function loginAsAdmin() {
  const admin = withPassword(seedUsers.admin);
  cy.request("POST", "/api/login", {
    email: admin.email,
    password: admin.password,
  });
}

export function loginAsCustomer(fallback: "api" | "e2e" = "e2e") {
  const customer = cypressCustomer(fallback);
  cy.request("POST", "/api/login", {
    email: customer.email,
    password: customer.password,
  });
  return customer;
}
