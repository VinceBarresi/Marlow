import { checkoutPage } from "../../pages/checkout.page";
import { orderPage } from "../../pages/order.page";
import { loginAsCustomer } from "../../support/login";

describe("gift receipt e2e", () => {
  it("checks out with a gift message and shows it on the order", () => {
    loginAsCustomer();
    cy.request("GET", "/api/products").then((response) => {
      const product = (response.body.products as { sku: string; available: number }[]).find(
        (row) => row.available > 0,
      );
      expect(product).to.not.equal(undefined);
      cy.request("PUT", "/api/cart/items", { sku: product!.sku, quantity: 1 });
      checkoutPage.visit();
      checkoutPage.fillGiftMessage("With love");
      checkoutPage.submit();
      cy.location("pathname", { timeout: 20000 }).should("match", /\/orders\/.+\/confirmed/);
      cy.location("pathname").then((path) => {
        const number = path.split("/")[2];
        orderPage.visit(number);
        orderPage.expectGiftMessage("With love");
        cy.get('[data-testid="order-download-receipt"]')
          .should("have.attr", "href")
          .and("include", "/receipt");
      });
    });
  });
});
