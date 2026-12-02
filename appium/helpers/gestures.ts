type ScrollTarget = ReturnType<WebdriverIO.Browser["$"]>;

/** Vertical swipe from mid-screen (new interaction vs click-only flows). */
export async function swipeUp(times = 1) {
  await swipeVertical(0.75, 0.3, times);
}

export async function swipeDown(times = 1) {
  await swipeVertical(0.3, 0.75, times);
}

async function swipeVertical(fromRatio: number, toRatio: number, times: number) {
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
            y: Math.floor(height * fromRatio),
          },
          { type: "pointerDown", button: 0 },
          { type: "pause", duration: 100 },
          {
            type: "pointerMove",
            duration: 400,
            x: Math.floor(width / 2),
            y: Math.floor(height * toRatio),
          },
          { type: "pointerUp", button: 0 },
        ],
      },
    ]);
    await driver.releaseActions();
  }
}

/**
 * Appium treats off-screen Compose/SwiftUI nodes as displayed.
 * A target is on screen only when its center sits in the middle of the window.
 */
async function viewportPlacement(
  element: ScrollTarget,
): Promise<"visible" | "above" | "below" | "missing"> {
  const exists = await element.isExisting().catch(() => false);
  if (!exists) return "missing";
  try {
    const loc = await element.getLocation();
    const size = await element.getSize();
    const { height, width } = await driver.getWindowSize();
    const top = loc.y;
    const bottom = loc.y + size.height;
    const centerX = loc.x + size.width / 2;
    if (centerX < 0 || centerX > width) return "missing";
    if (bottom <= 0) return "above";
    if (top >= height) return "below";
    if (top >= 0 && bottom <= height) return "visible";
    return top < 0 ? "above" : "below";
  } catch {
    return "missing";
  }
}

function accessibilityId(element: ScrollTarget): string {
  const raw = (element as { selector?: unknown }).selector;
  if (typeof raw === "string") return raw.startsWith("~") ? raw.slice(1) : "";
  if (raw && typeof raw === "object" && "value" in raw) {
    const value = (raw as { value?: unknown }).value;
    if (typeof value === "string") return value.replace(/^~/, "");
  }
  return "";
}

async function androidScrollIntoView(element: ScrollTarget) {
  const desc =
    accessibilityId(element) || (await element.getAttribute("content-desc").catch(() => ""));
  if (!desc) return;
  const escaped = desc.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  const target = $(
    `android=new UiScrollable(new UiSelector().scrollable(true)).scrollIntoView(new UiSelector().description("${escaped}"))`,
  );
  await target.waitForExist({ timeout: 8000 }).catch(() => undefined);
}

async function elementBottom(element: ScrollTarget): Promise<number | undefined> {
  try {
    const loc = await element.getLocation();
    const size = await element.getSize();
    return loc.y + size.height;
  } catch {
    return undefined;
  }
}

async function androidScrollBy(direction: "up" | "down") {
  const { width, height } = await driver.getWindowSize();
  await driver.execute("mobile: scrollGesture", {
    left: Math.floor(width * 0.08),
    top: Math.floor(height * 0.18),
    width: Math.floor(width * 0.84),
    height: Math.floor(height * 0.62),
    direction,
    percent: 0.85,
  });
}

/** Move content so a text field sits above where the keyboard will cover it. */
async function liftAboveKeyboard(element: ScrollTarget) {
  const { width, height } = await driver.getWindowSize();
  const limit = height * 0.48;
  for (let i = 0; i < 4; i++) {
    const bottom = await elementBottom(element);
    if (bottom === undefined || bottom <= limit) return;
    if (driver.isAndroid) {
      await driver.execute("mobile: scrollGesture", {
        left: Math.floor(width * 0.08),
        top: Math.floor(height * 0.12),
        width: Math.floor(width * 0.84),
        height: Math.floor(height * 0.45),
        direction: "down",
        percent: 0.7,
      });
    } else {
      await swipeVertical(0.42, 0.18, 1);
    }
  }
}

/** Scroll until the element is on screen, not merely present in the accessibility tree. */
export async function scrollUntilDisplayed(
  element: ScrollTarget,
  attempts = 6,
  options?: { roomForKeyboard?: boolean },
) {
  // Off-screen Compose nodes are omitted from the tree until scrolled in, so scroll before waiting.
  if (driver.isAndroid) {
    await androidScrollIntoView(element);
  }
  for (let i = 0; i < attempts; i++) {
    const placement = await viewportPlacement(element);
    const displayed = await element.isDisplayed().catch(() => false);
    if (placement === "visible" && displayed) break;
    if (placement === "visible") {
      await hideKeyboardSafe();
      break;
    }
    const goingUp = placement === "above";
    if (driver.isAndroid) await androidScrollBy(goingUp ? "up" : "down");
    else if (goingUp) await swipeDown(1);
    else await swipeUp(1);
  }
  if ((await viewportPlacement(element)) !== "visible") {
    await element.waitForDisplayed({ timeout: 5000 });
  }
  if ((await viewportPlacement(element)) !== "visible") {
    throw new Error("Element is still outside the visible screen after scrolling");
  }
  if (options?.roomForKeyboard) {
    await liftAboveKeyboard(element);
  }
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
    await driver.waitUntil(
      async () =>
        (await $$("-ios predicate string:label == 'Remove' OR name == 'wishlist-confirm-remove'"))
          .length > 0,
      { timeout: 5000, timeoutMsg: "Remove confirmation was not shown" },
    );
    const buttons = await $$(
      "-ios predicate string:label == 'Remove' OR name == 'wishlist-confirm-remove'",
    );
    for (const button of buttons) {
      const name = (await button.getAttribute("name")) || "";
      if (name === "Remove" || name === "wishlist-confirm-remove") {
        await button.click();
        return;
      }
    }
    await buttons[buttons.length - 1].click();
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
    if (!(await driver.isKeyboardShown().catch(() => false))) return;
    if (driver.isAndroid) {
      await driver.hideKeyboard();
      return;
    }
    const done = $("-ios predicate string:name == 'Done' OR name == 'Return'");
    if (await done.isDisplayed().catch(() => false)) {
      await done.click();
      return;
    }
    await driver.execute("mobile: hideKeyboard", { strategy: "tapOutside" });
  } catch {
    /* keyboard may already be dismissed */
  }
}
