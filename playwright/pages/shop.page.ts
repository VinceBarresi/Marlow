import { expect, type Page } from "@playwright/test";

export class ShopPage {
  constructor(private readonly page: Page) {}

  async goto() {
    const products = this.page.waitForResponse(
      (response) =>
        response.request().method() === "GET" &&
        new URL(response.url()).pathname === "/api/products",
    );
    await this.page.goto("/");
    await products;
  }

  async expectSaleBanner(label?: string) {
    await expect(this.page.getByTestId("sale-banner")).toBeVisible();
    if (label) await expect(this.page.getByTestId("sale-label")).toHaveText(label);
    await expect(this.page.getByTestId("sale-countdown")).toBeVisible();
  }
}
