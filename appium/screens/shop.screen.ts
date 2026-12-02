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
    if (driver.isAndroid) {
      // UiAutomator — first product row. descriptionStartsWith("product-") also matches product-image-*.
      const row = $(
        'android=new UiSelector().descriptionMatches("product-[A-Z]+-[0-9]+").instance(0)',
      );
      await row.waitForDisplayed({ timeout: 20000 });
      await withApiWait({ method: "GET", path: /^\/api\/products\/[^/?]+/ }, async () => {
        await row.click();
      });
      return;
    }
    // name BEGINSWITH 'product-' also matches product-image-*. Take the first row.
    const row = (
      await $$("-ios predicate string:name MATCHES 'product-[A-Z]+-[0-9]+'")
    )[0];
    if (!row) throw new Error("No product row on the shop screen");
    await row.waitForDisplayed({ timeout: 20000 });
    await withApiWait({ method: "GET", path: /^\/api\/products\/[^/?]+/ }, async () => {
      await row.click();
    });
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
