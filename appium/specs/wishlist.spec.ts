import { longPress } from "../helpers/gestures.js";
import { nativeCustomer } from "../helpers/seedUsers.js";
import { loginScreen } from "../screens/login.screen.js";
import { productScreen } from "../screens/product.screen.js";
import { shopScreen } from "../screens/shop.screen.js";
import { wishlistScreen } from "../screens/wishlist.screen.js";

describe("Marlow wishlist", () => {
  before(async () => {
    const who = nativeCustomer();
    await loginScreen.signIn(who.email, who.password);
    await shopScreen.waitForLoaded();
  });

  it("saves a product then removes it with confirm dialog", async () => {
    await shopScreen.openTab();
    await shopScreen.openFirstProduct();
    await productScreen.waitForLoaded();

    await productScreen.saveToWishlist();
    await expect(productScreen.wishlistMessage).toHaveText(/wishlist/i);

    await wishlistScreen.open();
    await longPress(wishlistScreen.title, 500);
    await expect(wishlistScreen.title).toBeDisplayed();

    if (driver.isAndroid) {
      const remove = $('android=new UiSelector().descriptionStartsWith("wishlist-remove-")');
      await remove.waitForDisplayed({ timeout: 15000 });
      const id = (await remove.getAttribute("contentDescription")) || "";
      const sku = id.replace("wishlist-remove-", "");
      await wishlistScreen.removeItem(sku);
      await driver.waitUntil(
        async () =>
          !(await $(`~wishlist-item-${sku}`)
            .isDisplayed()
            .catch(() => false)),
        { timeout: 10000, timeoutMsg: "wishlist item still visible after remove" },
      );
    } else {
      await driver.waitUntil(
        async () =>
          (await $$("-ios predicate string:name BEGINSWITH 'wishlist-remove-'")).length > 0,
        { timeout: 15000, timeoutMsg: "wishlist remove button was not shown" },
      );
      const remove = (await $$("-ios predicate string:name BEGINSWITH 'wishlist-remove-'"))[0];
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
