import { acceptConfirm } from "../helpers/gestures.js";

export class WishlistScreen {
  get tab() {
    return $("~tab-wishlist");
  }

  get title() {
    return $("~wishlist-title");
  }

  get empty() {
    return $("~wishlist-empty");
  }

  item(sku: string) {
    return $(`~wishlist-item-${sku}`);
  }

  remove(sku: string) {
    return $(`~wishlist-remove-${sku}`);
  }

  async open() {
    await this.tab.waitForDisplayed({ timeout: 15000 });
    await this.tab.click();
    await this.title.waitForDisplayed({ timeout: 15000 });
  }

  async waitForLoaded() {
    await this.title.waitForDisplayed({ timeout: 30000 });
  }

  async removeItem(sku: string) {
    await this.remove(sku).waitForDisplayed({ timeout: 15000 });
    await this.remove(sku).click();
    await acceptConfirm();
  }
}

export const wishlistScreen = new WishlistScreen();
