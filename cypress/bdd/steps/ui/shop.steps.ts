import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { shopPage } from "../../../pages/shop.page";
import { state } from "../../support/state";

When("they open the shop", () => {
  shopPage.visit();
});

Then("they see the shop", () => {
  shopPage.expectHome();
});

Then("the shop shows they are signed in", () => {
  shopPage.expectCustomer(state.email);
});

Given("a flash sale labeled {string} is active", (label: string) => {
  const endsAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  cy.intercept("GET", "**/api/sale", {
    statusCode: 200,
    body: { active: true, endsAt, label },
  });
});

Then("they see the sale {string}", (label: string) => {
  shopPage.expectSaleBanner(label);
});
