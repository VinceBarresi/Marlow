/** Shared seed logins. Password is always `datalab`. */

export const seedPassword = "datalab" as const;

export const seedUsers = {
  /** Manual / demo UI default (Mina). Prefer runner accounts in automation. */
  customer: {
    email: "customer@marlow.test",
    name: "Mina Adler",
  },
  cypressApi: {
    email: "cypress-api@marlow.test",
    name: "Cypress API",
  },
  cypressE2e: {
    email: "cypress-e2e@marlow.test",
    name: "Cypress E2E",
  },
  playwright1: {
    email: "playwright-1@marlow.test",
    name: "Playwright One",
  },
  playwright2: {
    email: "playwright-2@marlow.test",
    name: "Playwright Two",
  },
  ios: {
    email: "ios@marlow.test",
    name: "iOS Runner",
  },
  android: {
    email: "android@marlow.test",
    name: "Android Runner",
  },
  staff: {
    email: "staff@marlow.test",
    name: "Jordan Walsh",
  },
  admin: {
    email: "admin@marlow.test",
    name: "Avery Chen",
  },
} as const;

export type SeedUserKey = keyof typeof seedUsers;
export type SeedUser = {
  email: string;
  name: string;
  password: typeof seedPassword;
};

/** Resolve the customer for this worker (`MARLOW_CUSTOMER_EMAIL`) or a fallback. */
export function runnerCustomer(
  fallback: (typeof seedUsers)[Exclude<SeedUserKey, "staff" | "admin">] = seedUsers.customer,
): SeedUser {
  const email = process.env.MARLOW_CUSTOMER_EMAIL?.trim();
  if (email) {
    const known = Object.values(seedUsers).find((user) => user.email === email);
    return {
      email,
      name: known?.name ?? fallback.name,
      password: seedPassword,
    };
  }
  return { ...fallback, password: seedPassword };
}

export function withPassword(user: (typeof seedUsers)[SeedUserKey]): SeedUser {
  return { ...user, password: seedPassword };
}
