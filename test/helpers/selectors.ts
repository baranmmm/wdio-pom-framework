import { ANDROID_PACKAGE } from './configuration.js'

/**
 * Selector helpers, so every page and screen builds locators the same way.
 *
 * Preference order on mobile: accessibility id, then resource-id (Android) or predicate string (iOS),
 * then UiSelector or class chain, and XPath only as a last resort (slow and brittle).
 * On the web: data-test attributes first, then id, then CSS. No generated class names.
 */

/** One selector per platform. The right one is picked when the getter runs, inside the session. */
export interface PlatformSelectors {
    android: string
    ios: string
}

/** Picks the selector for the platform of the current session. */
export function onPlatform(selectors: PlatformSelectors): string {
    return driver.isIOS ? selectors.ios : selectors.android
}

// ---------------------------------------------------------------------------------------------
// Web
// ---------------------------------------------------------------------------------------------

/** Element with data-test="value", the attribute Sauce Demo adds for testing. */
export const byDataTest = (value: string): string => `[data-test="${value}"]`

/** Prefix match on data-test, for example all "add-to-cart-..." buttons. */
export const byDataTestStartingWith = (prefix: string): string => `[data-test^="${prefix}"]`

/** Turns a product name into the slug Sauce Demo uses in data-test values. */
export const toSlug = (text: string): string =>
    text.toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-|-$/g, '')

// ---------------------------------------------------------------------------------------------
// Mobile
// ---------------------------------------------------------------------------------------------

/** Accessibility id: content-desc on Android, accessibilityIdentifier on iOS. Works on both. */
export const byA11y = (id: string): string => `~${id}`

/** Android resource-id, for example byAndroidId('loginBtn'). */
export const byAndroidId = (id: string, pkg = ANDROID_PACKAGE): string => `id=${pkg}:id/${id}`

/** Android element with exactly this text. */
export const byAndroidText = (text: string): string =>
    `android=new UiSelector().text("${escapeQuotes(text)}")`

/** Android element whose text contains the value. */
export const byAndroidTextContains = (text: string): string =>
    `android=new UiSelector().textContains("${escapeQuotes(text)}")`

/** Android element with this resource-id and this text, for example one product title in a list. */
export const byAndroidIdAndText = (id: string, text: string, pkg = ANDROID_PACKAGE): string =>
    `android=new UiSelector().resourceId("${pkg}:id/${id}").text("${escapeQuotes(text)}")`

/** iOS NSPredicate selector, for example byIosPredicate('label BEGINSWITH "Total"'). */
export const byIosPredicate = (predicate: string): string => `-ios predicate string:${predicate}`

/** iOS element whose name or label is exactly this text. */
export const byIosText = (text: string): string =>
    byIosPredicate(`name == "${escapeQuotes(text)}" OR label == "${escapeQuotes(text)}"`)

/** iOS element of a given XCUIElementType, by position, for screens without identifiers. */
export const byIosTypeIndex = (type: string, index: number): string =>
    `-ios class chain:**/XCUIElementType${type}[${index}]`

function escapeQuotes(text: string): string {
    return text.replace(/"/g, '\\"')
}
