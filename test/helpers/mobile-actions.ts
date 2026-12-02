import type { ChainablePromiseElement } from 'webdriverio'
import { ANDROID_PACKAGE, Configuration, IOS_BUNDLE_ID } from './configuration.js'
import { Reporter } from './reporter.js'
import { byAndroidTextContains, byIosPredicate } from './selectors.js'

type ElementLike = ChainablePromiseElement

/**
 * Reusable mobile helpers for Android and iOS, the mobile partner of WebActions.
 * They use the cross-platform WebdriverIO mobile commands (tap, swipe, scrollIntoView, longPress),
 * so the same call works on UiAutomator2 and XCUITest. Every helper is a named report step.
 */
export const MobileActions = {

    /** The id of the app under test on the current platform. */
    appId(): string {
        return driver.isIOS ? IOS_BUNDLE_ID : ANDROID_PACKAGE
    },

    // ------------------------------------------------------------------------------------------
    // Touch and typing
    // ------------------------------------------------------------------------------------------

    /** Waits until the element is shown, then taps it. */
    async tap(element: ElementLike, description = 'element'): Promise<void> {
        await Reporter.step(`Tap ${description}`, async () => {
            await element.waitForDisplayed({ timeout: Configuration.timeoutMs() })
            await element.click()
        })
    },

    /** Clears the field, types the text and hides the keyboard, so it does not cover the next field. */
    async type(element: ElementLike, text: string, description = 'field', secret = false): Promise<void> {
        await Reporter.step(`Type ${secret ? '******' : `'${text}'`} into ${description}`, async () => {
            await element.waitForDisplayed({ timeout: Configuration.timeoutMs() })
            await element.clearValue()
            await element.setValue(text)
            await MobileActions.hideKeyboard()
        })
    },

    /** Fills several fields in order: [[element, value], ...]. */
    async fillForm(fields: Array<[ElementLike, string]>): Promise<void> {
        await Reporter.step('Fill the form', async () => {
            for (const [element, value] of fields) {
                await MobileActions.scrollUntilVisible(element)
                await element.clearValue()
                await element.setValue(value)
            }
            await MobileActions.hideKeyboard()
        })
    },

    async hideKeyboard(): Promise<void> {
        if (await driver.isKeyboardShown()) {
            // iOS has no back key, so hideKeyboard can fail on some keyboards: then tapping elsewhere is enough
            await driver.hideKeyboard().catch(() => undefined)
        }
    },

    /** Presses and holds the element, for context menus or drag handles. */
    async longPress(element: ElementLike, durationMs = 1_500): Promise<void> {
        await Reporter.step('Long press', async () => {
            await element.longPress({ duration: durationMs })
        })
    },

    /** Reads the text of each matching element, for example all product titles on a list screen. */
    async getTexts(selector: string): Promise<string[]> {
        const elements = await $$(selector).getElements()
        const texts: string[] = []
        for (const element of elements) {
            texts.push((await element.getText()).trim())
        }
        return texts
    },

    // ------------------------------------------------------------------------------------------
    // Scrolling and swiping
    // ------------------------------------------------------------------------------------------

    /** Scrolls down (or up) until the element is on screen. Fails after maxScrolls. */
    async scrollUntilVisible(element: ElementLike, direction: 'down' | 'up' = 'down', maxScrolls = 10): Promise<void> {
        if (await element.isDisplayed().catch(() => false)) {
            return
        }
        await Reporter.step(`Scroll ${direction} until the element is visible`, async () => {
            // An explicit swipe loop: element.scrollIntoView() does not move nested scroll containers
            // (My Demo App's catalog is a RecyclerView inside a ScrollView). Scrolling down = finger moves up.
            const swipeDirection = direction === 'down' ? 'up' : 'down'
            for (let i = 0; i < maxScrolls; i++) {
                await driver.swipe({ direction: swipeDirection, percent: 0.5 })
                if (await element.isDisplayed().catch(() => false)) {
                    // A swipe leaves the list flinging; a tap on a moving list only stops it, so wait until it rests
                    let last = ''
                    await browser.waitUntil(async () => {
                        const now = JSON.stringify(await element.getLocation())
                        const settled = now === last
                        last = now
                        return settled
                    }, { timeout: 5_000, interval: 300, timeoutMsg: 'The list did not stop scrolling' })
                    return
                }
            }
            throw new Error(`Element not visible after ${maxScrolls} scrolls ${direction}`)
        })
    },

    /**
     * Scrolls until an element showing the text appears and returns it. Android uses UiScrollable,
     * which scrolls inside the native list in one call; iOS uses a predicate plus scrollIntoView.
     */
    async scrollToText(text: string): Promise<WebdriverIO.Element> {
        return Reporter.step(`Scroll to '${text}'`, async () => {
            if (driver.isAndroid) {
                const selector = `android=new UiScrollable(new UiSelector().scrollable(true))`
                    + `.scrollIntoView(new UiSelector().textContains("${text}"))`
                return $(selector).getElement()
            }
            const element = $(byIosPredicate(`label CONTAINS "${text}" OR name CONTAINS "${text}"`))
            await element.scrollIntoView({ maxScrolls: 10 })
            return element.getElement()
        })
    },

    /** Swipes across the screen, for carousels and pull-to-refresh. */
    async swipe(direction: 'up' | 'down' | 'left' | 'right', percent = 0.8): Promise<void> {
        await Reporter.step(`Swipe ${direction}`, async () => {
            await driver.swipe({ direction, percent })
        })
    },

    /** Swipes inside one element only, for example a horizontal product carousel. */
    async swipeWithin(container: ElementLike, direction: 'up' | 'down' | 'left' | 'right'): Promise<void> {
        await Reporter.step(`Swipe ${direction} inside the element`, async () => {
            await driver.swipe({ direction, scrollableElement: await container.getElement() })
        })
    },

    // ------------------------------------------------------------------------------------------
    // Waiting
    // ------------------------------------------------------------------------------------------

    async waitUntilVisible(element: ElementLike, timeout = Configuration.timeoutMs()): Promise<void> {
        await element.waitForDisplayed({ timeout })
    },

    /** Waits until a loader or toast is gone. */
    async waitUntilHidden(element: ElementLike, timeout = Configuration.timeoutMs()): Promise<void> {
        await element.waitForDisplayed({ timeout, reverse: true })
    },

    /** Waits until an element with this text is shown anywhere on the screen. */
    async waitForText(text: string, timeout = Configuration.timeoutMs()): Promise<void> {
        const selector = driver.isIOS
            ? byIosPredicate(`label CONTAINS "${text}" OR name CONTAINS "${text}"`)
            : byAndroidTextContains(text)
        await $(selector).waitForDisplayed({ timeout, timeoutMsg: `'${text}' was not shown` })
    },

    // ------------------------------------------------------------------------------------------
    // App state
    // ------------------------------------------------------------------------------------------

    /**
     * Clears the app data (cart, login) and starts it again, so each test starts from the catalog
     * without reinstalling the app. Much faster than a new session per test.
     */
    async resetApp(): Promise<void> {
        await Reporter.step('Reset the app to a clean state', async () => {
            const appId = MobileActions.appId()
            await driver.terminateApp(appId)
            // Android: clears the app data with adb. iOS: works on the simulator only.
            await driver.execute('mobile: clearApp', driver.isIOS ? { bundleId: appId } : { appId })
            await driver.activateApp(appId)
        })
    },

    /** Closes and opens the app again, keeping its data. For "state survives a restart" checks. */
    async restartApp(): Promise<void> {
        await Reporter.step('Restart the app', async () => {
            await driver.terminateApp(MobileActions.appId())
            await driver.activateApp(MobileActions.appId())
        })
    },

    /** Sends the app to the background for some seconds and brings it back. */
    async backgroundApp(seconds = 3): Promise<void> {
        await Reporter.step(`Send the app to the background for ${seconds}s`, async () => {
            await driver.background(seconds)
        })
    },

    /** Android only: presses the system Back button. */
    async pressBack(): Promise<void> {
        await Reporter.step('Press Back', async () => {
            await driver.back()
        })
    },

    /** Rotates the device, to check that the layout and the entered data survive. */
    async rotate(orientation: 'LANDSCAPE' | 'PORTRAIT'): Promise<void> {
        await Reporter.step(`Rotate to ${orientation}`, async () => {
            await driver.setOrientation(orientation)
        })
    },

    /** Accepts a system permission dialog (location, camera, notifications) if one is open. */
    async acceptSystemAlertIfShown(): Promise<boolean> {
        try {
            if (driver.isIOS) {
                await driver.acceptAlert()
                return true
            }
            const allow = $('android=new UiSelector().resourceIdMatches(".*permission_allow.*button.*")')
            if (await allow.isDisplayed()) {
                await allow.click()
                return true
            }
        } catch {
            // No dialog was open
        }
        return false
    },

    /** Opens a deep link in the app, to jump straight to a screen and skip setup steps. */
    async openDeepLink(url: string): Promise<void> {
        await Reporter.step(`Open the deep link ${url}`, async () => {
            await driver.execute('mobile: deepLink', { url, package: MobileActions.appId() })
        })
    },

    // ------------------------------------------------------------------------------------------
    // Hybrid apps (native + WebView)
    // ------------------------------------------------------------------------------------------

    /** Switches into the first WebView, so the content can be tested with normal CSS selectors. */
    async switchToWebView(timeout = Configuration.timeoutMs()): Promise<void> {
        await Reporter.step('Switch to the WebView', async () => {
            await browser.waitUntil(async () => (await driver.getContexts()).length > 1,
                { timeout, timeoutMsg: 'No WebView context appeared' })
            const contexts = (await driver.getContexts()) as string[]
            await driver.switchContext(contexts.find((context) => context.includes('WEBVIEW'))!)
        })
    },

    async switchToNative(): Promise<void> {
        await driver.switchContext('NATIVE_APP')
    },

    // ------------------------------------------------------------------------------------------
    // Evidence
    // ------------------------------------------------------------------------------------------

    takeScreenshot: (name: string) => Reporter.screenshot(name),

    /** Attaches the native element tree: the fastest way to fix a locator that stopped matching. */
    attachScreenSource: (name = 'Screen source') => Reporter.pageSource(name),
}
