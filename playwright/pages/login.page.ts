import { expect, type Page } from "@playwright/test";
import { waitForRemotes } from "../support/remotes";

export class LoginPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto("/login");
    await waitForRemotes(this.page);
    await expect(this.page).toHaveURL(/\/login$/);
    await expect(this.page.getByTestId("login-title")).toBeVisible();
  }

  async signIn(email: string, password: string) {
    await this.page.getByTestId("login-email").fill(email);
    await this.page.getByTestId("login-password").fill(password);
    await this.page.getByTestId("login-submit").click();
    await this.page.waitForURL((url) => url.pathname === "/");
  }
}
