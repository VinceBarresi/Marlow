import { fillField } from "../helpers/fields.js";
import { hideKeyboardSafe, scrollUntilDisplayed } from "../helpers/gestures.js";

export class CheckoutScreen {
  get giftMessage() {
    return $("~gift-message");
  }

  get giftCount() {
    return $("~gift-message-count");
  }

  get submit() {
    return $("~checkout-submit");
  }

  get orderNumber() {
    return $("~checkout-order-number");
  }

  get done() {
    return $("~checkout-done");
  }

  async waitForLoaded() {
    await this.giftMessage.waitForDisplayed({ timeout: 30000 });
  }

  async typeGiftMessage(message: string) {
    await scrollUntilDisplayed(this.giftMessage);
    await fillField(this.giftMessage, message);
    await hideKeyboardSafe();
  }

  async placeOrder() {
    await scrollUntilDisplayed(this.submit);
    await this.submit.click();
    await this.orderNumber.waitForDisplayed({ timeout: 30000 });
  }

  async finish() {
    await this.done.waitForDisplayed({ timeout: 10000 });
    await this.done.click();
  }
}

export const checkoutScreen = new CheckoutScreen();
