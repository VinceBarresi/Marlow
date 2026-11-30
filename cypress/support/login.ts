import { seedPassword, seedUsers, withPassword } from "../../fixtures/seedUsers";

function cypressCustomerEmail(): string | undefined {
  const fromCypress = Cypress.env("MARLOW_CUSTOMER_EMAIL");
  if (typeof fromCypress === "string" && fromCypress.trim()) return fromCypress.trim();
  if (typeof process !== "undefined" && process.env.MARLOW_CUSTOMER_EMAIL?.trim()) {
    return process.env.MARLOW_CUSTOMER_EMAIL.trim();
  }
  return undefined;
}

/**
 * Customer for this Cypress worker.
 * Docker sets `MARLOW_CUSTOMER_EMAIL` / `CYPRESS_MARLOW_CUSTOMER_EMAIL` per API vs e2e worker.
 * Locally, pass `api` or `e2e` so suites do not share Mina’s cart.
 */
export function cypressCustomer(fallback: "api" | "e2e" = "e2e") {
  const email = cypressCustomerEmail();
  if (email) {
    const known = Object.values(seedUsers).find((user) => user.email === email);
    return {
      email,
      name: known?.name ?? "Cypress Runner",
      password: seedPassword,
    };
  }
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
