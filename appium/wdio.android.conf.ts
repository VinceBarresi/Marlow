import path from "node:path";
import { repoRoot, sharedConfig } from "./wdio.shared.js";

const appPath =
  process.env.MARLOW_ANDROID_APP_PATH ??
  path.join(repoRoot, "android/Marlow/app/build/outputs/apk/debug/app-debug.apk");

const deviceName = process.env.MARLOW_ANDROID_DEVICE ?? "Android Emulator";
const platformVersion = process.env.MARLOW_ANDROID_VERSION;
const udid = process.env.MARLOW_ANDROID_UDID;

process.env.APPIUM_HOME ??= path.join(repoRoot, ".appium");

export const config: WebdriverIO.Config = {
  ...sharedConfig,
  capabilities: [
    {
      platformName: "Android",
      "appium:automationName": "UiAutomator2",
      "appium:deviceName": deviceName,
      ...(platformVersion ? { "appium:platformVersion": platformVersion } : {}),
      ...(udid ? { "appium:udid": udid } : {}),
      "appium:app": appPath,
      "appium:enforceAppInstall": true,
      "appium:appPackage": "com.marlow.shop",
      "appium:appActivity": "com.marlow.shop.MainActivity",
      "appium:autoGrantPermissions": true,
      "appium:noReset": false,
      "appium:newCommandTimeout": 120,
      "appium:disableWindowAnimation": true,
    },
  ],
  services: [
    [
      "appium",
      {
        command: "appium",
        args: {
          relaxedSecurity: true,
        },
      },
    ],
  ],
};
