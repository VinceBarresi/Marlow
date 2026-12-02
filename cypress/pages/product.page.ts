export class Product {
  static name = "[data-testid=product-name]";
  static reviewRating = "[data-testid=product-review-rating]";
  static reviewBody = "[data-testid=product-review-body]";
  static reviewSubmit = "[data-testid=product-review-submit]";
  static reviewMessage = "[data-testid=product-review-message]";

  static visit(sku: string) {
    cy.visit(`/products/${encodeURIComponent(sku)}`);
    cy.location("pathname").should("eq", `/products/${sku}`);
  }

  static postReview(rating: string, body: string) {
    cy.get(this.reviewRating).type(`{selectall}${rating}`);
    cy.get(this.reviewBody).clear().type(body);
    cy.get(this.reviewSubmit).click();
  }

  static expectPosted() {
    cy.get(this.reviewMessage).should("have.text", "Review posted.");
  }
}
