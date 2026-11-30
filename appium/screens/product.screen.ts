import { mitmEnabled, waitForApi, withApiWait } from "../helpers/mitm.js";

export class ProductScreen {
  get name() {
    return $("~product-name");
  }

  get addToCart() {
    return $("~product-add");
  }

  get wishlistAdd() {
    return $("~product-wishlist-add");
  }

  get wishlistRemove() {
    return $("~product-wishlist-remove");
  }

  get wishlistMessage() {
    return $("~product-wishlist-message");
  }

  async waitForLoaded() {
    if (mitmEnabled()) {
      await waitForApi({ method: "GET", path: /^\/api\/products\/[^/?]+/ }, { timeout: 30000 });
      return;
    }
    await this.name.waitForDisplayed({ timeout: 30000 });
  }

  async addToCartItem() {
    await this.addToCart.waitForDisplayed({ timeout: 15000 });
    await withApiWait({ method: "PUT", path: "/api/cart/items" }, async () => {
      await this.addToCart.click();
    });
  }

  async saveToWishlist() {
    await this.wishlistAdd.waitForDisplayed({ timeout: 15000 });
    await withApiWait({ method: "PUT", path: "/api/wishlist/items" }, async () => {
      await this.wishlistAdd.click();
    });
    await this.wishlistMessage.waitForDisplayed({ timeout: 15000 });
  }
}

export const productScreen = new ProductScreen();
