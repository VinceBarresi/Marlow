import { expect, type Page } from "@playwright/test";
import { waitForRemotes } from "../support/remotes";

export class OrderPage {
  constructor(private readonly page: Page) {}

  async goto(number: string) {
    const orderDetail = this.page.waitForResponse(
      (response) =>
        response.request().method() === "GET" &&
        new URL(response.url()).pathname === `/api/orders/${number}`,
    );
    await this.page.goto(`/orders/${number}`);
    await waitForRemotes(this.page);
    await orderDetail;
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
