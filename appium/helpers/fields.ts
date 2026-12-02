import { scrollUntilDisplayed } from "./gestures.js";

/**
 * Compose OutlinedTextField often puts a11y on a non-EditText wrapper.
 * Click the a11y node, then type into the focused EditText on Android.
 */
function focusedEdit() {
  // UiAutomator — Compose puts the accessibility id on the field wrapper, not the EditText.
  return $('android=new UiSelector().className("android.widget.EditText").focused(true)');
}

async function tapField(field: ReturnType<WebdriverIO.Browser["$"]>) {
  const loc = await field.getLocation();
  const size = await field.getSize();
  const x = Math.floor(loc.x + size.width / 2);
  const y = Math.floor(loc.y + size.height * 0.65);
  await driver.performActions([
    {
      type: "pointer",
      id: "finger1",
      parameters: { pointerType: "touch" },
      actions: [
        { type: "pointerMove", duration: 0, x, y },
        { type: "pointerDown", button: 0 },
        { type: "pause", duration: 50 },
        { type: "pointerUp", button: 0 },
      ],
    },
  ]);
  await driver.releaseActions();
}

export async function fillField(field: ReturnType<WebdriverIO.Browser["$"]>, value: string) {
  await scrollUntilDisplayed(field, 6, { roomForKeyboard: true });
  await field.click();
  if (driver.isAndroid) {
    let edit = focusedEdit();
    if (!(await edit.isExisting())) {
      await tapField(field);
      edit = focusedEdit();
    }
    await edit.waitForExist({ timeout: 5000 });
    await edit.clearValue();
    await edit.setValue(value);
    return;
  }
  await field.clearValue();
  await field.setValue(value);
}
