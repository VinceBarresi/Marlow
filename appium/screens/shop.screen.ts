import { scrollUntilDisplayed } from "../helpers/gestures.js";
import { mitmEnabled, waitForApi, withApiWait } from "../helpers/mitm.js";

export class ShopScreen {
  get search() {
    return $("~shop-search");
  }

  get title() {
    return $("~shop-title");
  }

  get tabShop() {
    return $("~tab-shop");
  }

  get saleBanner() {
    return $("~sale-banner");
  }

  get saleLabel() {
    return $("~sale-label");
  }

  get saleCountdown() {
    return $("~sale-countdown");
  }

  product(sku: string) {
    return $(`~product-${sku}`);
  }

  async waitForLoaded() {
    if (mitmEnabled()) {
      await waitForApi({ method: "GET", path: /^\/api\/products(\?|$)/ }, { timeout: 30000 });
      return;
    }
    await this.search.waitForDisplayed({ timeout: 30000 });
  }

  async openTab() {
    await this.tabShop.click();
    await this.waitForLoaded();
  }

  async openFirstProduct() {
    // Prefer scrolling the product list into an openable row.
    const first = $$("~product-name")[0];
    // Products use product-{sku}; grab first matching accessibility id via UiAutomator/predicate.
    if (driver.isAndroid) {
      // UiAutomator — first product-* row in the shop list.
      const row = $('android=new UiSelector().descriptionStartsWith("product-")');
      await row.waitForDisplayed({ timeout: 20000 });
      await withApiWait({ method: "GET", path: /^\/api\/products\/[^/?]+/ }, async () => {
        await row.click();
      });
      return;
    }
    const row = $("-ios predicate string:name BEGINSWITH 'product-'");
    await row.waitForDisplayed({ timeout: 20000 });
    await withApiWait({ method: "GET", path: /^\/api\/products\/[^/?]+/ }, async () => {
      await row.click();
    });
    void first;
  }

  async expectSaleBannerVisible() {
    if (mitmEnabled()) {
      await waitForApi({ method: "GET", path: "/api/sale" }, { timeout: 30000 });
    }
    await scrollUntilDisplayed(this.saleBanner, 3);
    await expect(this.saleBanner).toBeDisplayed();
    await expect(this.saleLabel).toBeDisplayed();
    await expect(this.saleCountdown).toBeDisplayed();
    const label = await this.saleLabel.getText();
    expect(label.length).toBeGreaterThan(0);
    const countdown = await this.saleCountdown.getText();
    expect(countdown).toMatch(/\d|…|\.\.\.|Sale/);
  }
}

export const shopScreen = new ShopScreen();
