import { seedUsers, withPassword, type SeedUser } from "../../fixtures/seedUsers.js";

/** iOS and Android Appium suites use separate Redis carts/wishlists. */
export function nativeCustomer(): SeedUser {
  return withPassword(driver.isAndroid ? seedUsers.android : seedUsers.ios);
}
