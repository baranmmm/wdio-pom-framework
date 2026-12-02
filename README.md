# WebdriverIO POM Framework (Web + Android + iOS + API)

WebdriverIO 10 + TypeScript test framework built on the Page Object Model. One repository covers:

| Layer   | Target                                   | Driver                          |
|---------|------------------------------------------|---------------------------------|
| Web     | [Sauce Demo](https://www.saucedemo.com)  | Chrome / Firefox / Edge         |
| Android | Sauce Labs My Demo App (native)          | Appium 4 + UiAutomator2         |
| iOS     | Sauce Labs My Demo App (native)          | Appium 4 + XCUITest (Simulator) |
| API     | [Swagger Petstore](https://petstore.swagger.io) | Node fetch + JSON Schema (ajv) |

Every run produces one Allure report with named steps, screenshots and page source on failure,
and request/response attachments for API calls.

![Framework architecture](framework-architecture.png)

## Structure

```
config/
  wdio.shared.conf.ts     mocha, retries, Allure, screenshot + page source on failure
  wdio.web.conf.ts        browser capabilities (WEB_BROWSER, HEADLESS), BiDi on
  wdio.android.conf.ts    UiAutomator2 capabilities, Appium service
  wdio.ios.conf.ts        XCUITest capabilities (Simulator), same specs as Android
  wdio.api.conf.ts        API specs
test/                     everything that belongs to the tests lives here (as in the Java framework)
  helpers/
    configuration.ts      env var > .env > default (one place for all settings)
    reporter.ts           Allure steps, attachments, screenshots, page source
    selectors.ts          byDataTest, byA11y, byAndroidId, byIosPredicate, onPlatform(...)
    custom-commands.ts    element.safeClick(), element.clearAndType(), element.textOrEmpty()
    web-actions.ts        reusable web helpers (see below)
    mobile-actions.ts     reusable mobile helpers (see below)
  pageobjects/            base.page.ts, login.page.ts, inventory.page.ts, cart.page.ts,
                          checkout-*.page.ts, components/header.component.ts
  screenobjects/          base.screen.ts, catalog.screen.ts, product-detail.screen.ts, cart.screen.ts,
                          login.screen.ts, checkout-*.screen.ts, review-order.screen.ts,
                          components/header-bar.component.ts  (one class for Android AND iOS)
  api/                    api-client.ts, pet.api.ts, schema-validator.ts
  data/test-data.ts       users, products, error texts, builders (aPet, aShippingAddress, aPaymentCard)
  specs/web/              login (data-driven), inventory, checkout, quality
  specs/mobile/           checkout, cart, login  (run on Android and iOS)
  specs/api/              pet CRUD + schema checks
  resources/schemas/      pet.schema.json, api-error.schema.json
```

## Design rules

- **Page objects hold locators and actions, specs hold the assertions.** No selector in a spec.
- **Element getters, not stored elements.** `get loginButton() { return $(...) }` re-finds the element on every
  use, so there is no stale element.
- **Every page/screen knows when it is ready** (`pageReady` / `screenReady`). No `browser.pause()` anywhere.
- **One screen class per screen for both mobile platforms.** Each getter uses
  `onPlatform({ android: byAndroidId('cartBt'), ios: byA11y('Add To Cart') })`, so the mobile specs run
  unchanged on Android and iOS.
- **Locator priority:** web `data-test` > id > CSS; mobile accessibility id > resource-id / predicate >
  UiSelector / class chain > XPath (last resort).
- **Each test sets up its own state:** `WebActions.clearSession()` on the web, `MobileActions.resetApp()`
  (clears app data, no reinstall) on mobile. Tests can run in any order and in parallel (web).

## Reusable helpers

**WebActions** (twin of `UiActions` in the Java Playwright framework)

| Group | Helpers |
|---|---|
| Clicks and forms | `click`, `type` (masks secrets), `fillForm`, `fillAndSubmit`, `selectFromAutocomplete`, `selectByText`, `selectByValue`, `hoverAndClick`, `uploadFile`, `getTexts`, `parsePrice`, `readTable` (HTML and ARIA grids), `scrollUntilNoNewItems` (infinite scroll) |
| Dialogs | `acceptDialog` (returns the message), `dismissDialog`, `answerPrompt` |
| Tabs / frames | `clickAndSwitchToNewTab`, `switchToTab`, `withinFrame` (always switches back), `clickAndWaitForUrl` |
| Network (BiDi) | `clickAndWaitForResponse`, `mockJsonResponse`, `blockRequests`, `restoreNetwork`, `throttleNetwork` |
| Waits | `waitUntilHidden`, `waitUntilVisible`, `waitForText`, `waitForUrlContaining` |
| Session | `saveCookies`, `restoreCookies` (skip login), `clearSession`, `getCookie`, `setLocalStorage`, `getLocalStorage` |
| Evidence | `takeScreenshot`, `takeElementScreenshot` |
| Quality | `startRecordingNetwork().failedRequests()`, `measurePageLoad`, `findBrokenImages`, `findBrokenLinks` (parallel, de-duplicated) |

**MobileActions** (Android + iOS)

| Group | Helpers |
|---|---|
| Touch and typing | `tap`, `type` (hides the keyboard), `fillForm`, `hideKeyboard`, `longPress`, `getTexts` |
| Scroll / swipe | `scrollUntilVisible`, `scrollToText` (UiScrollable on Android, predicate on iOS), `swipe`, `swipeWithin` |
| Waits | `waitUntilVisible`, `waitUntilHidden`, `waitForText` |
| App state | `resetApp`, `restartApp`, `backgroundApp`, `pressBack`, `rotate`, `acceptSystemAlertIfShown`, `openDeepLink` |
| Hybrid apps | `switchToWebView`, `switchToNative` |
| Evidence | `takeScreenshot`, `attachScreenSource` |

## Setup

Requirements: Node 20.12+, Java (for the Allure report). Mobile: Android SDK with an emulator;
for iOS, macOS with Xcode.

```bash
npm install
cp .env.example .env        # optional, every setting has a default
```

## Running

```bash
# API and web
npm run api
npm run web                  # Chrome, 3 spec files in parallel
npm run web:headless
npm run web:smoke            # only tests tagged @smoke
WEB_BROWSER=firefox npm run web

# Android: start an emulator first (Android Studio > Device Manager, or `emulator -avd <name>`)
npm run download:android-app # puts the latest My Demo App APK into ./apps
npm run devices              # the emulator must be listed as "device"
npm run doctor               # checks ANDROID_HOME, adb, Java for UiAutomator2
npm run android
npm run android:smoke

# Report
npm run report
```

The Appium server is started and stopped by the Appium service. There is no need to run it by hand
(`npm run appium` exists for Appium Inspector sessions).

## iOS

The iOS run uses the same specs and the same screen classes as Android; only the selectors differ.

```bash
npm run setup:ios            # installs the XCUITest driver into this project's Appium
npm run doctor:ios
npm run download:ios-app     # My Demo App simulator build (.zip) into ./apps
open -a Simulator            # boot the simulator named in IOS_DEVICE_NAME (default "iPhone 16")
npm run ios
```

- **Simulator first.** The simulator build needs no Apple developer account, no signing and no device.
  This covers almost all functional tests.
- **Real iPhone later.** Needs WebDriverAgent signed with an Apple developer team:
  add `appium:udid`, `appium:xcodeOrgId` and `appium:xcodeSigningId: 'Apple Development'` and the
  real-device `.ipa`. Alternative: run on a device cloud (BrowserStack, Sauce Labs) with the same specs.
- **Selectors to confirm.** iOS selectors come from the app's storyboards and its XCUITest page objects.
  The ones marked `TODO verify on iOS` (login fields, cart total, cart badge) should be checked once
  with Appium Inspector. `login.spec.ts` is excluded from the iOS run until then.

## Configuration

| Variable | Default | Meaning |
|---|---|---|
| `WEB_BASE_URL` | https://www.saucedemo.com | Site under test |
| `WEB_BROWSER` | chrome | chrome, firefox, edge |
| `HEADLESS` | false | Run the browser without a window |
| `MAX_INSTANCES` | 3 | Web spec files that run at the same time |
| `API_BASE_URL` | https://petstore.swagger.io/v2/ | API under test |
| `TIMEOUT_MS` | 15000 | Default wait for elements |
| `TEST_RETRIES` | 1 | Re-runs of a failed test (0 = off) |
| `ANDROID_APP` / `IOS_APP` | newest file in ./apps | App to install |
| `ANDROID_UDID` | first device | Pick one of several connected devices |
| `IOS_DEVICE_NAME` | iPhone 16 | Simulator to use |
| `NO_RESET` | false | Keep app data between sessions (faster local debugging) |

## CI

`.github/workflows/tests.yml`: typecheck, then API and web (Chrome + Firefox) on every push and PR;
Android on an emulator in the nightly schedule or by hand. Allure results, screenshots and the Appium log
are uploaded as artifacts.
