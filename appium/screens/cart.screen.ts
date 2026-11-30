import { mitmEnabled, waitForApi, withApiWait } from "../helpers/mitm.js";

export class CartScreen {
  get tabCart() {
    return $("~tab-cart");
  }

  get empty() {
    // ContentUnavailableView can expose duplicate nodes; take the first match.
    return $$("~cart-empty")[0];
  }

  get checkout() {
    return $("~cart-checkout");
  }

  async open() {
    await this.tabCart.click();
    if (mitmEnabled()) {
      // Tab may keep the cart view alive (iOS); match first or latest GET /api/cart.
      await waitForApi({ method: "GET", path: /^\/api\/cart(\?|$)/ }, { timeout: 30000 });
    }
  }

  async goToCheckout() {
    await this.checkout.waitForDisplayed({ timeout: 20000 });
    await withApiWait({ method: "GET", path: "/api/payment-methods" }, async () => {
      await this.checkout.click();
    });
  }
}

export const cartScreen = new CartScreen();
