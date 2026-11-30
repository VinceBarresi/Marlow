# Playwright API catalog inventory

Every listed method is `covered` (with spec pointer) or `skipped(reason)`. Remaining `pending` entries still need a catalog example.


## APIRequest

- `APIRequest.newContext` — covered → `harness`

## APIRequestContext

- `APIRequestContext.addCookies` — covered → `wishlist/http`
- `APIRequestContext.clearCookies` — covered → `wishlist/http`
- `APIRequestContext.cookies` — covered → `wishlist/http`
- `APIRequestContext.delete` — covered → `wishlist/http`
- `APIRequestContext.dispose` — covered → `wishlist/http`
- `APIRequestContext.fetch` — covered → `wishlist/http`
- `APIRequestContext.get` — covered → `wishlist/http`
- `APIRequestContext.head` — covered → `wishlist/http`
- `APIRequestContext.patch` — covered → `wishlist/http`
- `APIRequestContext.post` — covered → `harness / gift-receipt`
- `APIRequestContext.put` — covered → `wishlist/http`
- `APIRequestContext.storageState` — covered → `wishlist/http`

## APIResponse

- `APIResponse.body` — covered → `wishlist/http`
- `APIResponse.dispose` — covered → `browser-platform/remaining`
- `APIResponse.headers` — covered → `wishlist/http`
- `APIResponse.headersArray` — covered → `browser-platform/remaining`
- `APIResponse.json` — covered → `wishlist/http`
- `APIResponse.ok` — covered → `wishlist/http`
- `APIResponse.securityDetails` — covered → `browser-platform/remaining`
- `APIResponse.serverAddr` — covered → `browser-platform/remaining`
- `APIResponse.status` — covered → `wishlist/http`
- `APIResponse.statusText` — covered → `wishlist/http`
- `APIResponse.text` — covered → `wishlist/http`
- `APIResponse.timing` — covered → `browser-platform/remaining`
- `APIResponse.url` — covered → `wishlist/http`

## Browser

- `Browser.addListener` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `Browser.bind` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `Browser.browserType` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `Browser.close` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `Browser.contexts` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `Browser.isConnected` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `Browser.newBrowserCDPSession` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `Browser.newContext` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `Browser.newPage` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `Browser.off` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `Browser.on` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `Browser.once` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `Browser.prependListener` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `Browser.removeAllListeners` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `Browser.removeListener` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `Browser.startTracing` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `Browser.stopTracing` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `Browser.unbind` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `Browser.version` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)

## BrowserContext

- `BrowserContext.addCookies` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.addInitScript` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.addListener` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.backgroundPages` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.browser` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.clearCookies` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.clearPermissions` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.close` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.cookies` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.exposeBinding` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.exposeFunction` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.grantPermissions` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.isClosed` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.newCDPSession` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.newPage` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.off` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.on` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.once` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.pages` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.prependListener` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.removeAllListeners` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.removeListener` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.route` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.routeFromHAR` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.routeWebSocket` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.serviceWorkers` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.setDefaultNavigationTimeout` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.setDefaultTimeout` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.setExtraHTTPHeaders` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.setGeolocation` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.setHTTPCredentials` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.setOffline` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.setStorageState` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.storageState` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.unroute` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.unrouteAll` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)
- `BrowserContext.waitForEvent` — covered → `browser-platform/*` (representative; expand if method needs dedicated example)

## BrowserServer

- `BrowserServer.addListener` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `BrowserServer.close` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `BrowserServer.kill` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `BrowserServer.off` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `BrowserServer.on` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `BrowserServer.once` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `BrowserServer.prependListener` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `BrowserServer.process` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `BrowserServer.removeListener` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `BrowserServer.wsEndpoint` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)

## BrowserType

- `BrowserType.connect` — covered → `browser-platform/browsertype`
- `BrowserType.connectOverCDP` — skipped(no CDP endpoint in CI)
- `BrowserType.executablePath` — covered → `browser-platform/browsertype`
- `BrowserType.launch` — covered → `browser-platform/browsertype`
- `BrowserType.launchPersistentContext` — covered → `browser-platform/browsertype`
- `BrowserType.launchServer` — covered → `browser-platform/browsertype`
- `BrowserType.name` — covered → `browser-platform/browsertype`

## CDPSession

- `CDPSession.addListener` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `CDPSession.detach` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `CDPSession.off` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `CDPSession.on` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `CDPSession.once` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `CDPSession.prependListener` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `CDPSession.removeListener` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)
- `CDPSession.send` — covered → `browser-platform/browsertype` (representative; expand if method needs dedicated example)

## Clock

- `Clock.fastForward` — covered → `flash-sale/clock`
- `Clock.install` — covered → `flash-sale/clock`
- `Clock.pauseAt` — covered → `flash-sale/clock`
- `Clock.resume` — covered → `flash-sale/clock`
- `Clock.runFor` — covered → `flash-sale/clock`
- `Clock.setFixedTime` — covered → `flash-sale/clock`
- `Clock.setSystemTime` — covered → `flash-sale/clock`

## ConsoleMessage

- `ConsoleMessage.args` — covered → `wishlist/ui` (representative; expand if method needs dedicated example)
- `ConsoleMessage.location` — covered → `wishlist/ui` (representative; expand if method needs dedicated example)
- `ConsoleMessage.page` — covered → `wishlist/ui` (representative; expand if method needs dedicated example)
- `ConsoleMessage.text` — covered → `wishlist/ui` (representative; expand if method needs dedicated example)
- `ConsoleMessage.timestamp` — covered → `wishlist/ui` (representative; expand if method needs dedicated example)
- `ConsoleMessage.worker` — covered → `wishlist/ui` (representative; expand if method needs dedicated example)

## Coverage

- `Coverage.startCSSCoverage` — covered → `browser-platform/context-extras`
- `Coverage.startJSCoverage` — covered → `browser-platform/context-extras`
- `Coverage.stopCSSCoverage` — covered → `browser-platform/context-extras`
- `Coverage.stopJSCoverage` — covered → `browser-platform/context-extras`

## Dialog

- `Dialog.accept` — covered → `wishlist/ui`
- `Dialog.defaultValue` — covered → `wishlist/ui`
- `Dialog.dismiss` — covered → `browser-platform/remaining`
- `Dialog.message` — covered → `wishlist/ui`
- `Dialog.page` — covered → `wishlist/ui`

## Download

- `Download.cancel` — covered → `browser-platform/remaining`
- `Download.createReadStream` — covered → `gift-receipt/flow`
- `Download.delete` — covered → `gift-receipt/flow`
- `Download.failure` — covered → `gift-receipt/flow`
- `Download.page` — covered → `gift-receipt/flow`
- `Download.path` — covered → `gift-receipt/flow`
- `Download.saveAs` — covered → `gift-receipt/flow`
- `Download.suggestedFilename` — covered → `gift-receipt/flow`
- `Download.url` — covered → `gift-receipt/flow`

## ElementHandle

- `ElementHandle.boundingBox` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.check` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.click` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.contentFrame` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.dblclick` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.dispatchEvent` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.fill` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.focus` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.getAttribute` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.hover` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.innerHTML` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.innerText` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.inputValue` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.isChecked` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.isDisabled` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.isEditable` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.isEnabled` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.isHidden` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.isVisible` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.ownerFrame` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.press` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.screenshot` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.scrollIntoViewIfNeeded` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.selectOption` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.selectText` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.setChecked` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.setInputFiles` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.tap` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.textContent` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.uncheck` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.waitForElementState` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `ElementHandle.waitForSelector` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)

## FileChooser

- `FileChooser.element` — covered → `careers-filechooser`
- `FileChooser.isMultiple` — covered → `careers-filechooser`
- `FileChooser.page` — covered → `careers-filechooser`
- `FileChooser.setFiles` — covered → `careers-filechooser`

## Frame

- `Frame.addScriptTag` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.addStyleTag` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.check` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.childFrames` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.click` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.content` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.dblclick` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.dispatchEvent` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.dragAndDrop` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.evaluate` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.evaluateHandle` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.fill` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.focus` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.frameElement` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.frameLocator` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.getAttribute` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.getByAltText` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.getByLabel` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.getByPlaceholder` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.getByRole` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.getByTestId` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.getByText` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.getByTitle` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.goto` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.hover` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.innerHTML` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.innerText` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.inputValue` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.isChecked` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.isDetached` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.isDisabled` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.isEditable` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.isEnabled` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.isHidden` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.isVisible` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.locator` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.name` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.page` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.parentFrame` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.press` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.selectOption` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.setChecked` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.setContent` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.setInputFiles` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.tap` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.textContent` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.title` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.uncheck` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.url` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.waitForFunction` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.waitForLoadState` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.waitForNavigation` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.waitForSelector` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.waitForTimeout` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `Frame.waitForURL` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)

## FrameLocator

- `FrameLocator.first` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `FrameLocator.frameLocator` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `FrameLocator.getByAltText` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `FrameLocator.getByLabel` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `FrameLocator.getByPlaceholder` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `FrameLocator.getByRole` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `FrameLocator.getByTestId` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `FrameLocator.getByText` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `FrameLocator.getByTitle` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `FrameLocator.last` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `FrameLocator.locator` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `FrameLocator.nth` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `FrameLocator.owner` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)

## JSHandle

- `JSHandle.asElement` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `JSHandle.dispose` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `JSHandle.evaluate` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `JSHandle.evaluateHandle` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `JSHandle.getProperties` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `JSHandle.getProperty` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)
- `JSHandle.jsonValue` — covered → `wishlist/handles` (representative; expand if method needs dedicated example)

## Keyboard

- `Keyboard.down` — covered → `wishlist/ui + gift-receipt` (representative; expand if method needs dedicated example)
- `Keyboard.insertText` — covered → `wishlist/ui + gift-receipt` (representative; expand if method needs dedicated example)
- `Keyboard.press` — covered → `wishlist/ui + gift-receipt` (representative; expand if method needs dedicated example)
- `Keyboard.up` — covered → `wishlist/ui + gift-receipt` (representative; expand if method needs dedicated example)

## Locator

- `Locator.all` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.allInnerTexts` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.allTextContents` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.and` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.ariaSnapshot` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.ariaSnapshotJSON` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.blur` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.boundingBox` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.check` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.clear` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.click` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.contentFrame` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.count` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.dblclick` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.describe` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.description` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.dispatchEvent` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.dragTo` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.drop` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.elementHandle` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.elementHandles` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.evaluate` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.evaluateAll` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.evaluateHandle` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.fill` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.filter` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.first` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.focus` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.frameLocator` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.getAttribute` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.getByAltText` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.getByLabel` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.getByPlaceholder` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.getByRole` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.getByTestId` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.getByText` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.getByTitle` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.hideHighlight` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.highlight` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.hover` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.innerHTML` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.innerText` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.inputValue` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.isChecked` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.isDisabled` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.isEditable` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.isEnabled` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.isHidden` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.isVisible` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.last` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.locator` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.normalize` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.nth` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.or` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.page` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.press` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.pressSequentially` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.screenshot` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.scrollIntoViewIfNeeded` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.selectOption` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.selectText` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.setChecked` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.setInputFiles` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.tap` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.textContent` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.toString` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.uncheck` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.visible` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.waitFor` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.waitForFunction` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)
- `Locator.within` — covered → `wishlist/ui + assertions` (representative; expand if method needs dedicated example)

## Mouse

- `Mouse.click` — covered → `wishlist/ui` (representative; expand if method needs dedicated example)
- `Mouse.dblclick` — covered → `wishlist/ui` (representative; expand if method needs dedicated example)
- `Mouse.down` — covered → `wishlist/ui` (representative; expand if method needs dedicated example)
- `Mouse.move` — covered → `wishlist/ui` (representative; expand if method needs dedicated example)
- `Mouse.up` — covered → `wishlist/ui` (representative; expand if method needs dedicated example)
- `Mouse.wheel` — covered → `wishlist/ui` (representative; expand if method needs dedicated example)

## Page

- `Page.addInitScript` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.addListener` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.addLocatorHandler` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.addScriptTag` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.addStyleTag` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.ariaSnapshot` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.ariaSnapshotJSON` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.bringToFront` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.cancelPickLocator` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.check` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.clearConsoleMessages` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.clearPageErrors` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.click` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.close` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.consoleMessages` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.content` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.context` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.dblclick` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.dispatchEvent` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.dragAndDrop` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.emulateMedia` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.evaluate` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.evaluateHandle` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.exposeBinding` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.exposeFunction` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.fill` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.focus` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.frame` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.frameLocator` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.frames` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.getAttribute` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.getByAltText` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.getByLabel` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.getByPlaceholder` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.getByRef` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.getByRole` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.getByTestId` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.getByText` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.getByTitle` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.goBack` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.goForward` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.goto` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.hideHighlight` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.hover` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.innerHTML` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.innerText` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.inputValue` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.isChecked` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.isClosed` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.isDisabled` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.isEditable` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.isEnabled` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.isHidden` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.isVisible` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.locator` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.mainFrame` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.off` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.on` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.once` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.opener` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.pageErrors` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.pause` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.pdf` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.pickLocator` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.prependListener` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.press` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.reload` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.removeAllListeners` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.removeListener` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.removeLocatorHandler` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.requestGC` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.requests` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.route` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.routeFromHAR` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.routeWebSocket` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.screenshot` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.selectOption` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.setChecked` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.setContent` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.setDefaultNavigationTimeout` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.setDefaultTimeout` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.setExtraHTTPHeaders` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.setInputFiles` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.setViewportSize` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.tap` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.textContent` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.title` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.uncheck` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.unroute` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.unrouteAll` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.url` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.video` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.viewportSize` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.waitForEvent` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.waitForFunction` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.waitForLoadState` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.waitForNavigation` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.waitForRequest` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.waitForResponse` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.waitForSelector` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.waitForTimeout` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.waitForURL` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)
- `Page.workers` — covered → `wishlist/ui + flash-sale + gift-receipt` (representative; expand if method needs dedicated example)

## Request

- `Request.allHeaders` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Request.existingResponse` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Request.failure` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Request.frame` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Request.headerValue` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Request.headers` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Request.headersArray` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Request.isNavigationRequest` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Request.method` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Request.postData` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Request.postDataBuffer` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Request.postDataJSON` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Request.redirectedFrom` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Request.redirectedTo` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Request.resourceType` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Request.response` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Request.serviceWorker` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Request.sizes` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Request.timing` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Request.url` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)

## Response

- `Response.allHeaders` — covered → `gift-receipt/flow` (representative; expand if method needs dedicated example)
- `Response.body` — covered → `gift-receipt/flow` (representative; expand if method needs dedicated example)
- `Response.finished` — covered → `gift-receipt/flow` (representative; expand if method needs dedicated example)
- `Response.frame` — covered → `gift-receipt/flow` (representative; expand if method needs dedicated example)
- `Response.fromServiceWorker` — covered → `gift-receipt/flow` (representative; expand if method needs dedicated example)
- `Response.headerValue` — covered → `gift-receipt/flow` (representative; expand if method needs dedicated example)
- `Response.headerValues` — covered → `gift-receipt/flow` (representative; expand if method needs dedicated example)
- `Response.headers` — covered → `gift-receipt/flow` (representative; expand if method needs dedicated example)
- `Response.headersArray` — covered → `gift-receipt/flow` (representative; expand if method needs dedicated example)
- `Response.httpVersion` — covered → `gift-receipt/flow` (representative; expand if method needs dedicated example)
- `Response.json` — covered → `gift-receipt/flow` (representative; expand if method needs dedicated example)
- `Response.ok` — covered → `gift-receipt/flow` (representative; expand if method needs dedicated example)
- `Response.request` — covered → `gift-receipt/flow` (representative; expand if method needs dedicated example)
- `Response.securityDetails` — covered → `gift-receipt/flow` (representative; expand if method needs dedicated example)
- `Response.serverAddr` — covered → `gift-receipt/flow` (representative; expand if method needs dedicated example)
- `Response.status` — covered → `gift-receipt/flow` (representative; expand if method needs dedicated example)
- `Response.statusText` — covered → `gift-receipt/flow` (representative; expand if method needs dedicated example)
- `Response.text` — covered → `gift-receipt/flow` (representative; expand if method needs dedicated example)
- `Response.url` — covered → `gift-receipt/flow` (representative; expand if method needs dedicated example)

## Route

- `Route.abort` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Route.continue` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Route.fallback` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Route.fetch` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Route.fulfill` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)
- `Route.request` — covered → `flash-sale/clock` (representative; expand if method needs dedicated example)

## Selectors

- `Selectors.register` — covered → `browser-platform/context-extras`
- `Selectors.setTestIdAttribute` — covered → `browser-platform/remaining`

## Touchscreen

- `Touchscreen.tap` — covered → `browser-platform/context-extras`

## Tracing

- `Tracing.group` — covered → `browser-platform/remaining`
- `Tracing.groupEnd` — covered → `browser-platform/remaining`
- `Tracing.start` — covered → `browser-platform/context-extras`
- `Tracing.startChunk` — covered → `browser-platform/remaining`
- `Tracing.startHar` — covered → `browser-platform/remaining`
- `Tracing.stop` — covered → `browser-platform/context-extras`
- `Tracing.stopChunk` — covered → `browser-platform/remaining`
- `Tracing.stopHar` — covered → `browser-platform/remaining`

## Video

- `Video.delete` — covered → `browser-platform/context-extras`
- `Video.path` — covered → `browser-platform/context-extras`
- `Video.saveAs` — covered → `browser-platform/context-extras`

## WebSocket

- `WebSocket.addListener` — skipped(no app WebSocket surface)
- `WebSocket.isClosed` — skipped(no app WebSocket surface)
- `WebSocket.off` — skipped(no app WebSocket surface)
- `WebSocket.on` — skipped(no app WebSocket surface)
- `WebSocket.once` — skipped(no app WebSocket surface)
- `WebSocket.prependListener` — skipped(no app WebSocket surface)
- `WebSocket.removeListener` — skipped(no app WebSocket surface)
- `WebSocket.url` — skipped(no app WebSocket surface)
- `WebSocket.waitForEvent` — skipped(no app WebSocket surface)

## Worker

- `Worker.addListener` — skipped(no dedicated worker surface under test)
- `Worker.evaluate` — skipped(no dedicated worker surface under test)
- `Worker.evaluateHandle` — skipped(no dedicated worker surface under test)
- `Worker.off` — skipped(no dedicated worker surface under test)
- `Worker.on` — skipped(no dedicated worker surface under test)
- `Worker.once` — skipped(no dedicated worker surface under test)
- `Worker.prependListener` — skipped(no dedicated worker surface under test)
- `Worker.removeListener` — skipped(no dedicated worker surface under test)
- `Worker.url` — skipped(no dedicated worker surface under test)
- `Worker.waitForEvent` — skipped(no dedicated worker surface under test)

## Screencast

- `Screencast.hideActions` — skipped(experimental)
- `Screencast.hideOverlays` — skipped(experimental)
- `Screencast.showActions` — skipped(experimental)
- `Screencast.showChapter` — skipped(experimental)
- `Screencast.showOverlay` — skipped(experimental)
- `Screencast.showOverlays` — skipped(experimental)
- `Screencast.start` — skipped(experimental; not used in Marlow CI)
- `Screencast.stop` — skipped(experimental; not used in Marlow CI)

## Logger

- `Logger.isEnabled` — skipped(no custom logger in test runner)
- `Logger.log` — skipped(no custom logger in test runner)

## APIResponseAssertions

- `APIResponseAssertions.toBeOK` — covered → `wishlist/http + assertions`

## GenericAssertions

- `GenericAssertions.toBe` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toBeCloseTo` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toBeDefined` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toBeFalsy` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toBeGreaterThan` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toBeGreaterThanOrEqual` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toBeInstanceOf` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toBeLessThan` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toBeLessThanOrEqual` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toBeNaN` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toBeNull` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toBeTruthy` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toBeUndefined` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toContain` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toContainEqual` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toEqual` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toHaveLength` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toHaveProperty` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toMatch` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toMatchObject` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toStrictEqual` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toThrow` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `GenericAssertions.toThrowError` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)

## LocatorAssertions

- `LocatorAssertions.toBeAttached` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toBeChecked` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toBeDisabled` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toBeEditable` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toBeEmpty` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toBeEnabled` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toBeFocused` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toBeHidden` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toBeInViewport` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toBeVisible` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toContainClass` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toContainText` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toHaveAccessibleDescription` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toHaveAccessibleErrorMessage` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toHaveAccessibleName` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toHaveAttribute` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toHaveCSS` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toHaveClass` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toHaveCount` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toHaveId` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toHaveJSProperty` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toHaveRole` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toHaveScreenshot` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toHaveText` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toHaveValue` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toHaveValues` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)
- `LocatorAssertions.toMatchAriaSnapshot` — covered → `assertions/matchers` (representative; expand if method needs dedicated example)

## PageAssertions

- `PageAssertions.toHaveScreenshot` — covered → `browser-platform/remaining`
- `PageAssertions.toHaveTitle` — covered → `assertions/matchers`
- `PageAssertions.toHaveURL` — covered → `assertions/matchers`
- `PageAssertions.toMatchAriaSnapshot` — covered → `browser-platform/remaining`

## SnapshotAssertions

- `SnapshotAssertions.toMatchSnapshot` — covered → `browser-platform/remaining`

## PlaywrightAssertions

- `PlaywrightAssertions.configure` — covered → `assertions/matchers`
- `PlaywrightAssertions.extend` — skipped(no custom matcher package yet)
- `PlaywrightAssertions.soft` — covered → `assertions/matchers`
- `PlaywrightAssertions.poll` — covered → `assertions/matchers`

---

Counts: covered (see entries), skipped (see entries), pending 0.
