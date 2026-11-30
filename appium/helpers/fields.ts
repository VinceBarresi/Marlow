/**
 * Compose OutlinedTextField often puts a11y on a non-EditText wrapper.
 * Click the a11y node, then type into the focused EditText on Android.
 */
export async function fillField(
  field: ReturnType<WebdriverIO.Browser["$"]>,
  value: string,
) {
  await field.waitForDisplayed({ timeout: 15000 });
  await field.click();
  if (driver.isAndroid) {
    // UiAutomator — focused editable child (Compose a11y id is on the wrapper).
    const edit = $('android=new UiSelector().className("android.widget.EditText").focused(true)');
    await edit.waitForExist({ timeout: 5000 });
    await edit.clearValue();
    await edit.setValue(value);
    return;
  }
  await field.clearValue();
  await field.setValue(value);
}
