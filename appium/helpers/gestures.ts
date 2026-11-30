/** Vertical swipe from mid-screen (new interaction vs click-only flows). */
export async function swipeUp(times = 1) {
  const { width, height } = await driver.getWindowSize();
  for (let i = 0; i < times; i++) {
    await driver.performActions([
      {
        type: "pointer",
        id: "finger1",
        parameters: { pointerType: "touch" },
        actions: [
          {
            type: "pointerMove",
            duration: 0,
            x: Math.floor(width / 2),
            y: Math.floor(height * 0.75),
          },
          { type: "pointerDown", button: 0 },
          { type: "pause", duration: 100 },
          {
            type: "pointerMove",
            duration: 400,
            x: Math.floor(width / 2),
            y: Math.floor(height * 0.25),
          },
          { type: "pointerUp", button: 0 },
        ],
      },
    ]);
    await driver.releaseActions();
  }
}

/** Scroll/swipe until the element is displayed or attempts are exhausted. */
export async function scrollUntilDisplayed(
  element: ReturnType<WebdriverIO.Browser["$"]>,
  attempts = 6,
) {
  for (let i = 0; i < attempts; i++) {
    if (await element.isDisplayed().catch(() => false)) return;
    await swipeUp(1);
  }
  await element.waitForDisplayed({ timeout: 5000 });
}

/** Long-press via W3C actions (new interaction). */
export async function longPress(element: ReturnType<WebdriverIO.Browser["$"]>, ms = 800) {
  await element.waitForDisplayed({ timeout: 15000 });
  const loc = await element.getLocation();
  const size = await element.getSize();
  const x = Math.floor(loc.x + size.width / 2);
  const y = Math.floor(loc.y + size.height / 2);
  await driver.performActions([
    {
      type: "pointer",
      id: "finger1",
      parameters: { pointerType: "touch" },
      actions: [
        { type: "pointerMove", duration: 0, x, y },
        { type: "pointerDown", button: 0 },
        { type: "pause", duration: ms },
        { type: "pointerUp", button: 0 },
      ],
    },
  ]);
  await driver.releaseActions();
}

/** Accept native confirmation dialog / alert (wishlist remove). */
export async function acceptConfirm() {
  if (driver.isIOS) {
    const remove = $("~wishlist-confirm-remove");
    if (await remove.isDisplayed().catch(() => false)) {
      await remove.click();
      return;
    }
    // Predicate fallback for system sheet button label.
    const byLabel = $("-ios predicate string:label == 'Remove' OR name == 'Remove'");
    await byLabel.waitForDisplayed({ timeout: 5000 });
    await byLabel.click();
    return;
  }
  const remove = $("~wishlist-confirm-remove");
  if (await remove.isDisplayed().catch(() => false)) {
    await remove.click();
    return;
  }
  await driver.acceptAlert();
}

export async function hideKeyboardSafe() {
  try {
    if (driver.isAndroid) {
      await driver.hideKeyboard();
    } else {
      const done = $("~Done");
      if (await done.isDisplayed().catch(() => false)) await done.click();
    }
  } catch {
    /* keyboard may already be dismissed */
  }
}
