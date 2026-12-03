import { expect, test } from "@playwright/test";
import { loginAsCustomer } from "./support/login";
import { waitForRemotes } from "./support/remotes";

test("signs in through the API and opens the shop", async ({ page }) => {
  const who = await loginAsCustomer(page);

  await page.goto("/");
  await waitForRemotes(page);

  await expect(page.getByTestId("nav-user")).toContainText(who.email);
  await expect(page.getByTestId("shop-title")).toHaveText("Shop", { timeout: 20000 });
  await expect(page).toHaveURL(/\/$/);
});
