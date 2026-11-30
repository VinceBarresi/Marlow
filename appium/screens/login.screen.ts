import { fillField } from "../helpers/fields.js";
import { mitmEnabled, waitForApi, withApiWait } from "../helpers/mitm.js";

export class LoginScreen {
  get email() {
    return $("~login-email");
  }

  get password() {
    return $("~login-password");
  }

  get submit() {
    return $("~login-submit");
  }

  get error() {
    return $("~login-error");
  }

  async waitForLoaded() {
    await this.email.waitForDisplayed({ timeout: 30000 });
  }

  async signIn(email: string, password: string) {
    await this.waitForLoaded();
    await fillField(this.email, email);
    await fillField(this.password, password);
    await withApiWait({ method: "POST", path: "/api/login" }, async () => {
      await this.submit.click();
    });
    if (!mitmEnabled()) {
      // Session shell appears after login when MITM is off.
      await $("~tab-shop").waitForDisplayed({ timeout: 30000 });
    } else {
      await waitForApi({ method: "GET", path: /^\/api\/products(\?|$)/ }, { timeout: 30000 });
    }
  }
}

export const loginScreen = new LoginScreen();
