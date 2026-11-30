import { fillField } from "../helpers/fields.js";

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
    await this.submit.click();
  }
}

export const loginScreen = new LoginScreen();
