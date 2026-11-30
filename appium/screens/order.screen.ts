import { scrollUntilDisplayed } from "../helpers/gestures.js";

export class OrderScreen {
  get tabOrders() {
    return $("~tab-orders");
  }

  get status() {
    return $("~order-status");
  }

  get giftMessage() {
    return $("~order-gift-message");
  }

  get downloadReceipt() {
    return $("~order-download-receipt");
  }

  get receiptBody() {
    return $("~order-receipt-body");
  }

  get receiptClose() {
    return $("~order-receipt-close");
  }

  orderRow(number: string) {
    return $(`~order-${number}`);
  }

  async openTab() {
    await this.tabOrders.click();
  }

  async openReceipt() {
    await scrollUntilDisplayed(this.downloadReceipt);
    await this.downloadReceipt.click();
    await this.receiptBody.waitForDisplayed({ timeout: 15000 });
  }
}

export const orderScreen = new OrderScreen();
