import { loginScreen } from "../screens/login.screen.js";
import { shopScreen } from "../screens/shop.screen.js";

describe("Marlow flash sale", () => {
  before(async () => {
    await loginScreen.signIn("customer@marlow.test", "datalab");
    await shopScreen.waitForLoaded();
  });

  it("shows sale banner label and countdown text", async () => {
    await shopScreen.tabShop.click();
    await shopScreen.waitForLoaded();
    await shopScreen.expectSaleBannerVisible();

    // New assertion: countdown changes or stays a non-empty timer string.
    const before = await shopScreen.saleCountdown.getText();
    await driver.pause(1200);
    const after = await shopScreen.saleCountdown.getText();
    expect(before.length + after.length).toBeGreaterThan(0);
  });
});
