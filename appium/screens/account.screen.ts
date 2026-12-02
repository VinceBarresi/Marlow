import { scrollUntilDisplayed } from "../helpers/gestures.js";
import { mitmEnabled, withApiWait } from "../helpers/mitm.js";

export class AccountScreen {
  get tabAccount() {
    return $("~tab-account");
  }

  get name() {
    return $("~account-name");
  }

  get email() {
    return $("~account-email");
  }

  get logout() {
    return $("~account-logout");
  }

  async open() {
    await this.tabAccount.click();
    await this.email.waitForDisplayed({ timeout: 15000 });
  }

  async signOut() {
    await this.open();
    await scrollUntilDisplayed(this.logout);
    await withApiWait({ method: "POST", path: "/api/logout" }, async () => {
      await this.logout.click();
    });
    if (!mitmEnabled()) {
      await $("~login-email").waitForDisplayed({ timeout: 15000 });
    }
  }
}

export const accountScreen = new AccountScreen();
