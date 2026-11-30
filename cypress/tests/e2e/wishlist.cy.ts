import { wishlistPage } from "../../pages/wishlist.page";
import { loginAsCustomer } from "../../support/login";

describe("wishlist e2e", () => {
  it("saves from product and removes from list", () => {
    loginAsCustomer();
    cy.request("GET", "/api/products").then((response) => {
      const product = (response.body.products as { sku: string; available: number }[]).find(
        (row) => row.available > 0,
      );
      expect(product).to.not.equal(undefined);
      const sku = product!.sku;

      cy.visit(`/products/${sku}`);
      cy.get('[data-testid="product-wishlist-add"]', { timeout: 20000 }).click();
      cy.get('[data-testid="product-wishlist-message"]').should("contain.text", "wishlist");

      wishlistPage.visit();
      wishlistPage.expectItem(sku);
      cy.on("window:confirm", () => true);
      wishlistPage.remove(sku);
      cy.get(`[data-testid="wishlist-item-${sku}"]`).should("not.exist");
    });
  });
});
