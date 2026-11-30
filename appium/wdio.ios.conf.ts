import path from "node:path";
import { iosApiBaseUrl, mitmEnabled, repoRoot, sharedConfig } from "./wdio.shared.js";

const appPath =
  process.env.MARLOW_APP_PATH ??
  path.join(repoRoot, "ios/Marlow/build/Build/Products/Debug-iphonesimulator/Marlow.app");

const deviceName = process.env.MARLOW_IOS_DEVICE ?? "iPhone 16";
const platformVersion = process.env.MARLOW_IOS_VERSION;

process.env.APPIUM_HOME ??= path.join(repoRoot, ".appium");

const processArguments = mitmEnabled()
  ? {
      args: [] as string[],
      env: {
        MARLOW_API_BASE: iosApiBaseUrl(),
      },
    }
  : undefined;

export const config: WebdriverIO.Config = {
  ...sharedConfig,
  capabilities: [
    {
      platformName: "iOS",
      "appium:automationName": "XCUITest",
      "appium:deviceName": deviceName,
      ...(platformVersion ? { "appium:platformVersion": platformVersion } : {}),
      "appium:app": appPath,
      "appium:noReset": false,
      "appium:newCommandTimeout": 120,
      "appium:wdaLaunchTimeout": 120000,
      "appium:wdaConnectionTimeout": 120000,
      ...(processArguments ? { "appium:processArguments": processArguments } : {}),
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
