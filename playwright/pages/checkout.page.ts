import { expect, type Page } from "@playwright/test";
import { waitForRemotes } from "../support/remotes";

export class CheckoutPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto("/checkout");
    await waitForRemotes(this.page);
  }

  async fillGiftMessage(message: string) {
    await this.page.getByTestId("gift-message").fill(message);
  }

  async submit() {
    await this.page.getByTestId("checkout-submit").click();
  }

  async expectOnConfirmed() {
    await expect(this.page).toHaveURL(/\/orders\/.+\/confirmed/);
  }
}
