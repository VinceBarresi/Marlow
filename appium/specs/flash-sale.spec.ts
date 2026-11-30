import { nativeCustomer } from "../helpers/seedUsers.js";
import { loginScreen } from "../screens/login.screen.js";
import { shopScreen } from "../screens/shop.screen.js";

describe("Marlow flash sale", () => {
  before(async () => {
    const who = nativeCustomer();
    await loginScreen.signIn(who.email, who.password);
    await shopScreen.waitForLoaded();
  });

  it("shows sale banner label and countdown text", async () => {
    await shopScreen.openTab();
    await shopScreen.expectSaleBannerVisible();

    const before = await shopScreen.saleCountdown.getText();
    await driver.pause(1200);
    const after = await shopScreen.saleCountdown.getText();
    expect(before.length + after.length).toBeGreaterThan(0);
  });
});
