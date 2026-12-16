import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { checkoutPage } from "../../../pages/checkout.page";
import { orderPage } from "../../../pages/order.page";
import { state } from "../../support/state";

When("they check out with the gift message {string}", (message: string) => {
  checkoutPage.visit();
  checkoutPage.fillGiftMessage(message);
  checkoutPage.submit();
  cy.location("pathname", { timeout: 20000 }).should("match", /\/orders\/.+\/confirmed/);
  cy.location("pathname").then((pathname) => {
    const number = pathname.match(/\/orders\/([^/]+)\/confirmed/)?.[1];
    expect(number, "order number").to.be.a("string");
    state.orderNumber = number!;
  });
});

Then("the order shows the gift message {string}", (message: string) => {
  orderPage.visit(state.orderNumber);
  orderPage.expectGiftMessage(message);
});

Then("they can download the receipt", () => {
  orderPage.expectCanDownload();
});
