export const wishlistPage = {
  visit() {
    cy.visit("/wishlist");
  },
  expectEmpty() {
    cy.get('[data-testid="wishlist-title"]').should("have.text", "Wishlist");
    cy.get('[data-testid="wishlist-empty"]').should("be.visible");
  },
  expectItem(sku: string) {
    cy.get(`[data-testid="wishlist-item-${sku}"]`).should("be.visible");
  },
  remove(sku: string) {
    cy.on("window:confirm", () => true);
    cy.get(`[data-testid="wishlist-remove-${sku}"]`).click();
  },
  expectRemoved(sku: string) {
    cy.get(`[data-testid="wishlist-item-${sku}"]`).should("not.exist");
  },
};
