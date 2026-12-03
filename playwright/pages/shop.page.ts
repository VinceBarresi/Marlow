import { expect, type Page } from "@playwright/test";
import { waitForRemotes } from "../support/remotes";

export class ShopPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto("/");
    await waitForRemotes(this.page);
  }

  async expectSaleBanner(label?: string) {
    await expect(this.page.getByTestId("sale-banner")).toBeVisible();
    if (label) await expect(this.page.getByTestId("sale-label")).toHaveText(label);
    await expect(this.page.getByTestId("sale-countdown")).toBeVisible();
  }
}
