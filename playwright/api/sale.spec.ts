import { expect, test } from "@playwright/test";
import { playwrightCustomer } from "../support/login";

test.describe("sale API", () => {
  test("returns sale window", async ({ request }) => {
    const who = playwrightCustomer();
    await request.post("/api/login", {
      data: { email: who.email, password: who.password },
    });
    const response = await request.get("/api/sale");
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Object.keys(body).sort()).toEqual(["active", "endsAt", "label"]);
    expect(typeof body.active).toBe("boolean");
    expect(body.endsAt).toMatch(/\d{4}-\d{2}-\d{2}/);
    expect(typeof body.label).toBe("string");
    expect(Number.isNaN(Date.parse(body.endsAt))).toBe(false);
  });
});
