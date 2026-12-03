import { expect, type Page } from "@playwright/test";
import { waitForRemotes } from "../support/remotes";

export class OrderPage {
  constructor(private readonly page: Page) {}

  async goto(number: string) {
    await this.page.goto(`/orders/${number}`);
    await waitForRemotes(this.page);
  }

  async expectGiftMessage(message: string) {
    await expect(this.page.getByTestId("order-gift-message")).toContainText(message);
  }

  async downloadReceipt() {
    const downloadPromise = this.page.waitForEvent("download");
    await this.page.getByTestId("order-download-receipt").click();
    return downloadPromise;
  }
}
