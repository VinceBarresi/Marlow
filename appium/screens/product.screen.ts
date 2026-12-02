import { acceptConfirm, scrollUntilDisplayed } from "../helpers/gestures.js";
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
    if (mitmEnabled()) {
      await waitForApi({ method: "GET", path: /^\/api\/wishlist(\?|$)/ }, { timeout: 20000 });
    }
    if (driver.isIOS) {
      await scrollUntilDisplayed(
        $(
          "-ios predicate string:name == 'product-wishlist-add' OR name == 'product-wishlist-remove'",
        ),
      );
    }
    // A previous run may already have saved this product. Remove it, then save again.
    if (await this.wishlistRemove.isExisting()) {
      await scrollUntilDisplayed(this.wishlistRemove);
      const after = Date.now();
      await this.wishlistRemove.click();
      await withApiWait(
        { method: "DELETE", path: /^\/api\/wishlist\/items\// },
        async () => {
          await acceptConfirm();
        },
        { after },
      );
      await this.wishlistAdd.waitForExist({ timeout: 15000 });
    }
    await scrollUntilDisplayed(this.wishlistAdd);
    await withApiWait({ method: "PUT", path: "/api/wishlist/items" }, async () => {
      await this.wishlistAdd.click();
    });
    await scrollUntilDisplayed(this.wishlistMessage);
  }
}

export const productScreen = new ProductScreen();
