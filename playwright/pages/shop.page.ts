import { expect, type Page } from "@playwright/test";
import { waitForRemotes } from "../support/remotes";

export class ShopPage {
  constructor(private readonly page: Page) {}

  async goto() {
    const products = this.page.waitForResponse(
      (response) =>
        response.request().method() === "GET" &&
        new URL(response.url()).pathname === "/api/products",
    );
    await this.page.goto("/");
    await waitForRemotes(this.page);
    await products;
  }

  async expectSaleBanner(label?: string) {
    await expect(this.page.getByTestId("sale-banner")).toBeVisible();
    if (label) await expect(this.page.getByTestId("sale-label")).toHaveText(label);
    await expect(this.page.getByTestId("sale-countdown")).toBeVisible();
  }

  async expectCustomer(email: string) {
    await expect(this.page.getByTestId("nav-user")).toContainText(email);
  }

  async expectTitle(title: string) {
    await expect(this.page.getByTestId("shop-title")).toHaveText(title, { timeout: 20000 });
  }

  async expectHome() {
    await expect(this.page).toHaveURL(/\/$/);
  }
}
