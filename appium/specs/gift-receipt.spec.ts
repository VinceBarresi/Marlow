import { hideKeyboardSafe, scrollUntilDisplayed, swipeUp } from "../helpers/gestures.js";
import { cartScreen } from "../screens/cart.screen.js";
import { checkoutScreen } from "../screens/checkout.screen.js";
import { nativeCustomer } from "../helpers/seedUsers.js";
import { loginScreen } from "../screens/login.screen.js";
import { orderScreen } from "../screens/order.screen.js";
import { productScreen } from "../screens/product.screen.js";
import { shopScreen } from "../screens/shop.screen.js";

describe("Marlow gift message + receipt", () => {
  before(async () => {
    const who = nativeCustomer();
    await loginScreen.signIn(who.email, who.password);
    await shopScreen.waitForLoaded();
  });

  it("types a gift message, places an order, and opens the receipt", async () => {
    await shopScreen.openTab();
    await shopScreen.openFirstProduct();
    await productScreen.waitForLoaded();
    await scrollUntilDisplayed(productScreen.addToCart);
    await expect(productScreen.addToCart).toBeEnabled();
    await productScreen.addToCartItem();

    await cartScreen.open();
    await cartScreen.goToCheckout();
    await checkoutScreen.waitForLoaded();
    await checkoutScreen.typeGiftMessage("Happy birthday from Marlow");
    await hideKeyboardSafe();
    await expect(checkoutScreen.giftCount).toHaveText(/\/200/);

    await swipeUp(2);
    await scrollUntilDisplayed(checkoutScreen.submit);
    await expect(checkoutScreen.submit).toBeEnabled();
    await checkoutScreen.placeOrder();

    const number = await checkoutScreen.orderNumber.getText();
    expect(number.length).toBeGreaterThan(0);
    await checkoutScreen.finish();

    await orderScreen.openTab();
    await orderScreen.openOrder(number);

    await scrollUntilDisplayed(orderScreen.giftMessage);
    await expect(orderScreen.giftMessage).toHaveText(/Happy birthday/);

    await orderScreen.openReceipt();
    if (driver.isIOS) {
      await driver.waitUntil(
        async () =>
          (
            await $$(
              "-ios predicate string:label CONTAINS[c] 'happy birthday' OR label CONTAINS[c] 'marlow receipt'",
            )
          ).length > 0,
        { timeout: 15000, timeoutMsg: "receipt text was not visible" },
      );
    } else {
      await expect(orderScreen.receiptBody).toHaveText(
        /Marlow receipt|Gift message|Happy birthday/i,
      );
    }
    await orderScreen.receiptClose.click();
  });
});
