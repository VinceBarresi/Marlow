import { expect, type Page } from "@playwright/test";
import { waitForRemotes } from "../support/remotes";

export class WishlistPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto("/wishlist");
    await waitForRemotes(this.page);
  }

  async expectEmpty() {
    await expect(this.page.getByTestId("wishlist-title")).toHaveText("Wishlist");
    await expect(this.page.getByTestId("wishlist-empty")).toBeVisible();
  }

  async expectItem(sku: string) {
    await expect(this.page.getByTestId(`wishlist-item-${sku}`)).toBeVisible();
  }

  async remove(sku: string) {
    this.page.once("dialog", (dialog) => void dialog.accept());
    await this.page.getByTestId(`wishlist-remove-${sku}`).click();
  }

  async expectRemoved(sku: string) {
    await expect(this.page.getByTestId(`wishlist-item-${sku}`)).toHaveCount(0);
  }
}
