import { expect, type Page } from "@playwright/test";
import { waitForRemotes } from "../support/remotes";

export class ProductPage {
  constructor(private readonly page: Page) {}

  async goto(sku: string) {
    await this.page.goto(`/products/${encodeURIComponent(sku)}`);
    await waitForRemotes(this.page);
    await expect(this.page).toHaveURL(new RegExp(`/products/${sku}$`));
    await expect(this.page.getByTestId("product-name")).toBeVisible();
  }

  async addToWishlist() {
    await this.page.getByTestId("product-wishlist-add").click();
  }

  async expectWishlistAdded() {
    await expect(this.page.getByTestId("product-wishlist-message")).toContainText(/wishlist/i);
  }

  async postReview(rating: string, body: string) {
    await this.page.getByTestId("product-review-rating").fill(rating);
    await this.page.getByTestId("product-review-body").fill(body);
    await this.page.getByTestId("product-review-submit").click();
  }

  async expectOnProduct(sku: string) {
    await expect(this.page).toHaveURL(new RegExp(`/products/${sku}$`));
  }

  async expectPosted() {
    await expect(this.page.getByTestId("product-review-message")).toHaveText("Review posted.");
  }
}
