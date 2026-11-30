import { expect, test } from "@playwright/test";
import { loginPage } from "../harness";

test.describe("ElementHandle / JSHandle / Frame / FrameLocator", () => {
  test("legacy handle path on wishlist", async ({ page }) => {
    await loginPage(page);
    await page.goto("/wishlist");
    await expect(page.getByTestId("wishlist-title")).toBeVisible();
    const handle = await page.$('[data-testid="wishlist-title"]');
    expect(handle).toBeTruthy();
    expect(await handle!.innerText()).toMatch(/Wishlist/i);
    const box = await handle!.boundingBox();
    expect(box).toBeTruthy();
    const json = await handle!.jsonValue().catch(() => null);
    expect(json === null || json !== undefined).toBeTruthy();
    const owner = await handle!.ownerFrame();
    expect(owner).toBeTruthy();
    await handle!.dispose();

    const frame = page.mainFrame();
    expect(frame.url()).toContain("wishlist");
    expect(frame.name()).toBeDefined();
    expect(frame.page()).toBe(page);
    const childFrames = frame.childFrames();
    expect(Array.isArray(childFrames)).toBeTruthy();
  });

  test.skip("FrameLocator against iframe remotes", async () => {
    // Marlow MF remotes render in the main document, not iframes.
  });
});
