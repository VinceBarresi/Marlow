import { expect, test } from "@playwright/test";
import { loginPage } from "../harness";

test.describe("assertion classes", () => {
  test("APIResponseAssertions + GenericAssertions + PageAssertions", async ({ page, request }) => {
    await loginPage(page);
    const sale = await request.get("/api/sale");
    await expect(sale).toBeOK();

    const soft = expect.configure({ soft: true, timeout: 5_000 });
    soft(1 + 1).toBe(2);
    expect.soft(true).toBeTruthy();

    expect(null).toBeNull();
    expect(undefined).toBeUndefined();
    expect(undefined).not.toBeDefined();
    expect(false).toBeFalsy();
    expect(1).toBeTruthy();
    expect(1.1).toBeCloseTo(1.1);
    expect(3).toBeGreaterThan(2);
    expect(3).toBeGreaterThanOrEqual(3);
    expect(1).toBeLessThan(2);
    expect(1).toBeLessThanOrEqual(1);
    expect(Number.NaN).toBeNaN();
    expect([1, 2]).toContain(1);
    expect([{ a: 1 }]).toContainEqual({ a: 1 });
    expect({ a: 1 }).toEqual({ a: 1 });
    expect({ a: 1 }).toStrictEqual({ a: 1 });
    expect({ a: 1, b: 2 }).toMatchObject({ a: 1 });
    expect({ a: 1 }).toHaveProperty("a");
    expect([1, 2]).toHaveLength(2);
    expect("hello").toMatch(/hell/);
    expect(() => {
      throw new Error("x");
    }).toThrow();
    expect(() => {
      throw new Error("x");
    }).toThrowError(/x/);
    expect(Error).toBeInstanceOf(Function);

    await page.goto("/wishlist");
    await expect(page).toHaveURL(/wishlist/);
    await expect(page).toHaveTitle(/.+/);
  });

  test("LocatorAssertions + SnapshotAssertions", async ({ page }) => {
    await loginPage(page);
    await page.goto("/");
    const title = page.getByTestId("shop-title");
    await expect(title).toBeVisible();
    await expect(title).toBeAttached();
    await expect(title).toBeEnabled();
    await expect(title).toContainText(/Shop/i);
    await expect(title).toHaveText(/Shop/i);
    await expect(title).toHaveCount(1);
    await expect(title).toBeInViewport();
    await expect(title).not.toBeHidden();
    await expect(title).toHaveAccessibleName(/.*/);
    await expect(page.getByTestId("shop-title")).toMatchAriaSnapshot(`
      - heading "Shop" [level=1]
    `);
  });

  test("expect.poll", async ({ page }) => {
    await loginPage(page);
    await page.goto("/");
    await expect.poll(async () => page.getByTestId("shop-title").isVisible()).toBeTruthy();
  });
});
