import { expect, type Page } from "@playwright/test";
import { waitForRemotes } from "../support/remotes";

export class AccountPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto("/account");
    await waitForRemotes(this.page);
    await expect(this.page).toHaveURL(/\/account$/);
    await expect(this.page.getByTestId("account-notifications-title")).toHaveText("Notices");
  }

  async expectNotice(text: string) {
    await expect(this.page.getByTestId("account-notifications-list")).toBeVisible();
    await expect(this.page.getByTestId("account-notifications-list")).toContainText(text);
  }
}
