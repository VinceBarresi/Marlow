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
    await this.name.waitForDisplayed({ timeout: 30000 });
  }

  async saveToWishlist() {
    await this.wishlistAdd.waitForDisplayed({ timeout: 15000 });
    await this.wishlistAdd.click();
    await this.wishlistMessage.waitForDisplayed({ timeout: 15000 });
  }
}

export const productScreen = new ProductScreen();
