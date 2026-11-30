import { longPress } from "../helpers/gestures.js";
import { loginScreen } from "../screens/login.screen.js";
import { productScreen } from "../screens/product.screen.js";
import { shopScreen } from "../screens/shop.screen.js";
import { wishlistScreen } from "../screens/wishlist.screen.js";

describe("Marlow wishlist", () => {
  before(async () => {
    await loginScreen.signIn("customer@marlow.test", "datalab");
    await shopScreen.waitForLoaded();
  });

  it("saves a product then removes it with confirm dialog", async () => {
    await shopScreen.tabShop.click();
    await shopScreen.waitForLoaded();
    await shopScreen.openFirstProduct();
    await productScreen.waitForLoaded();

    // New assertion style: enabled + text, not only toBeDisplayed.
    await expect(productScreen.wishlistAdd).toBeEnabled();
    await productScreen.saveToWishlist();
    await expect(productScreen.wishlistMessage).toHaveText(/wishlist/i);

    await wishlistScreen.open();
    // New interaction: long-press the wishlist title (smoke for gesture helpers).
    await longPress(wishlistScreen.title, 500);
    await expect(wishlistScreen.title).toBeDisplayed();

    // Find a remove button and confirm.
    if (driver.isAndroid) {
      const remove = $('android=new UiSelector().descriptionStartsWith("wishlist-remove-")');
      await remove.waitForDisplayed({ timeout: 15000 });
      const id = (await remove.getAttribute("contentDescription")) || "";
      const sku = id.replace("wishlist-remove-", "");
      await remove.click();
      const confirm = $("~wishlist-confirm-remove");
      await confirm.waitForDisplayed({ timeout: 5000 });
      await expect(confirm).toBeDisplayed();
      await confirm.click();
      await driver.waitUntil(
        async () =>
          !(await $(`~wishlist-item-${sku}`)
            .isDisplayed()
            .catch(() => false)),
        { timeout: 10000, timeoutMsg: "wishlist item still visible after remove" },
      );
    } else {
      const remove = $("-ios predicate string:name BEGINSWITH 'wishlist-remove-'");
      await remove.waitForDisplayed({ timeout: 15000 });
      const id = (await remove.getAttribute("name")) || "";
      const sku = id.replace("wishlist-remove-", "");
      await wishlistScreen.removeItem(sku);
      await driver.waitUntil(
        async () =>
          !(await $(`~wishlist-item-${sku}`)
            .isDisplayed()
            .catch(() => false)),
        { timeout: 10000, timeoutMsg: "wishlist item still visible after remove" },
      );
    }
  });
});
