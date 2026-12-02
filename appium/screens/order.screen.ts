import { scrollUntilDisplayed } from "../helpers/gestures.js";
import { mitmEnabled, waitForApi, withApiWait } from "../helpers/mitm.js";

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
    if (mitmEnabled()) {
      await waitForApi({ method: "GET", path: /^\/api\/orders(\?|$)/ }, { timeout: 30000 });
    }
  }

  async openOrder(number: string) {
    const row = this.orderRow(number);
    await row.waitForDisplayed({ timeout: 20000 });
    await withApiWait(
      { method: "GET", path: new RegExp(`^/api/orders/${number}(\\?|$)`) },
      async () => {
        await row.click();
      },
    );
    await this.status.waitForDisplayed({ timeout: mitmEnabled() ? 10000 : 15000 });
  }

  async openReceipt() {
    await scrollUntilDisplayed(this.downloadReceipt);
    await withApiWait({ method: "GET", path: /\/api\/orders\/[^/]+\/receipt$/ }, async () => {
      await this.downloadReceipt.click();
    });
    await this.receiptClose.waitForExist({ timeout: 15000 });
    if (driver.isAndroid) await scrollUntilDisplayed(this.receiptBody);
  }
}

export const orderScreen = new OrderScreen();
