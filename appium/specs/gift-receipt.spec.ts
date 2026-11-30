import { hideKeyboardSafe, scrollUntilDisplayed, swipeUp } from "../helpers/gestures.js";
import { cartScreen } from "../screens/cart.screen.js";
import { checkoutScreen } from "../screens/checkout.screen.js";
import { loginScreen } from "../screens/login.screen.js";
import { orderScreen } from "../screens/order.screen.js";
import { productScreen } from "../screens/product.screen.js";
import { shopScreen } from "../screens/shop.screen.js";

describe("Marlow gift message + receipt", () => {
  before(async () => {
    await loginScreen.signIn("customer@marlow.test", "datalab");
    await shopScreen.waitForLoaded();
  });

  it("types a gift message, places an order, and opens the receipt", async () => {
    await shopScreen.tabShop.click();
    await shopScreen.openFirstProduct();
    await productScreen.waitForLoaded();
    await scrollUntilDisplayed(productScreen.addToCart);
    await expect(productScreen.addToCart).toBeEnabled();
    await productScreen.addToCart.click();

    await cartScreen.open();
    await cartScreen.checkout.waitForDisplayed({ timeout: 20000 });
    await cartScreen.checkout.click();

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
    const row = orderScreen.orderRow(number);
    await row.waitForDisplayed({ timeout: 20000 });
    await row.click();

    await orderScreen.status.waitForDisplayed({ timeout: 15000 });
    await scrollUntilDisplayed(orderScreen.giftMessage);
    await expect(orderScreen.giftMessage).toHaveText(/Happy birthday/);

    await orderScreen.openReceipt();
    await expect(orderScreen.receiptBody).toHaveText(/Marlow receipt|Gift message|Happy birthday/i);
    await orderScreen.receiptClose.click();
  });
});
