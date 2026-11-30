import { acceptConfirm } from "../helpers/gestures.js";
import { mitmEnabled, waitForApi, withApiWait } from "../helpers/mitm.js";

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
    if (mitmEnabled()) {
      await waitForApi({ method: "GET", path: /^\/api\/wishlist(\?|$)/ }, { timeout: 30000 });
    }
    await this.title.waitForDisplayed({ timeout: 15000 });
  }

  async waitForLoaded() {
    if (mitmEnabled()) {
      await waitForApi({ method: "GET", path: /^\/api\/wishlist(\?|$)/ }, { timeout: 30000 });
      return;
    }
    await this.title.waitForDisplayed({ timeout: 30000 });
  }

  async removeItem(sku: string) {
    await this.remove(sku).waitForDisplayed({ timeout: 15000 });
    await this.remove(sku).click();
    const after = Date.now();
    await withApiWait(
      { method: "DELETE", path: `/api/wishlist/items/${sku}` },
      async () => {
        await acceptConfirm();
      },
      { after },
    );
    if (mitmEnabled()) {
      await waitForApi(
        { method: "GET", path: /^\/api\/wishlist(\?|$)/ },
        { timeout: 15000, after },
      );
    }
  }
}

export const wishlistScreen = new WishlistScreen();
