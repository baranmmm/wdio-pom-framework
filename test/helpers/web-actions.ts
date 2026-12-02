import fs from 'node:fs'
import path from 'node:path'
import type { ChainablePromiseElement } from 'webdriverio'
import { Configuration, REPORTS_DIR } from './configuration.js'
import { Reporter } from './reporter.js'

/** What a helper acts on: the chainable result of $(), as page objects return it. */
export type ElementLike = ChainablePromiseElement

/** A cookie as returned by browser.getCookies. */
export type Cookie = Awaited<ReturnType<WebdriverIO.Browser['getCookies']>>[number]

/** A finished network call, as recorded by browser.mock. */
export interface NetworkCall {
    method: string
    url: string
    status: number
}

/**
 * Reusable web helpers for any site, the WebdriverIO version of UiActions in the Java framework.
 * Every helper is a named step, so it shows up in the Allure report. Grouped by purpose:
 * clicks and forms, dialogs, tabs and navigation, network, waiting, session, evidence, quality checks.
 */
export const WebActions = {

    // ------------------------------------------------------------------------------------------
    // Clicks and forms
    // ------------------------------------------------------------------------------------------

    /** Waits until the element can be clicked, then clicks it. Avoids clicks on covered or disabled elements. */
    async click(element: ElementLike, description = 'element'): Promise<void> {
        await Reporter.step(`Click ${description}`, async () => {
            await element.waitForClickable()
            await element.click()
        })
    },

    /** Clears the field and types the text. Pass `secret` for passwords, so the value is not logged. */
    async type(element: ElementLike, text: string, description = 'field', secret = false): Promise<void> {
        await Reporter.step(`Type ${secret ? '******' : `'${text}'`} into ${description}`, async () => {
            await element.waitForDisplayed()
            await element.clearValue()
            await element.setValue(text)
        })
    },

    /** Fills every field in the list, in order: [[element, value], ...]. */
    async fillForm(fields: Array<[ElementLike, string]>): Promise<void> {
        await Reporter.step('Fill the form', async () => {
            for (const [element, value] of fields) {
                await element.waitForDisplayed()
                await element.clearValue()
                await element.setValue(value)
            }
        })
    },

    /** Types into the field and presses Enter, for search boxes and single-field forms. */
    async fillAndSubmit(element: ElementLike, text: string): Promise<void> {
        await Reporter.step(`Type '${text}' and press Enter`, async () => {
            await element.setValue(text)
            await browser.keys('Enter')
        })
    },

    /** Types into an autocomplete field key by key, then clicks the suggestion that shows the text. */
    async selectFromAutocomplete(input: ElementLike, text: string, suggestionSelector: string): Promise<void> {
        await Reporter.step(`Type '${text}' and pick it from the suggestions`, async () => {
            await input.click()
            for (const character of text) {
                await browser.keys(character)
            }
            const suggestion = $(`${suggestionSelector}*=${text}`)
            await suggestion.waitForClickable()
            await suggestion.click()
        })
    },

    /** Selects an option of a <select> by its visible text. */
    async selectByText(select: ElementLike, text: string): Promise<void> {
        await Reporter.step(`Select '${text}'`, async () => {
            await select.waitForDisplayed()
            await select.selectByVisibleText(text)
        })
    },

    /** Selects an option of a <select> by its value attribute. */
    async selectByValue(select: ElementLike, value: string): Promise<void> {
        await Reporter.step(`Select the option with value '${value}'`, async () => {
            await select.waitForDisplayed()
            await select.selectByAttribute('value', value)
        })
    },

    /** Hovers over a menu and clicks an item that only appears on hover. */
    async hoverAndClick(hoverTarget: ElementLike, clickTarget: ElementLike): Promise<void> {
        await Reporter.step('Hover and click the revealed item', async () => {
            await hoverTarget.moveTo()
            await clickTarget.waitForClickable()
            await clickTarget.click()
        })
    },

    /**
     * Uploads a local file through an <input type="file">. setFiles also sends the file to a remote
     * grid when needed and works on inputs hidden behind a styled button.
     */
    async uploadFile(fileInput: ElementLike, filePath: string): Promise<void> {
        await Reporter.step(`Upload ${path.basename(filePath)}`, async () => {
            await fileInput.setFiles(path.resolve(filePath))
        })
    },

    /** Reads the texts of all matching elements, for example every price on a listing page. */
    async getTexts(selector: string): Promise<string[]> {
        const elements = await $$(selector).getElements()
        const texts: string[] = []
        for (const element of elements) {
            texts.push((await element.getText()).trim())
        }
        return texts
    },

    /** Turns texts like "$29.99" or "Item total: $39.98" into numbers. */
    parsePrice(text: string): number {
        const match = text.replace(/,/g, '').match(/-?\d+(\.\d+)?/)
        if (!match) {
            throw new Error(`No price found in '${text}'`)
        }
        return Number(match[0])
    },

    /**
     * Reads a table into rows of { column header: cell text }. Works with HTML tables (th/td)
     * and ARIA grids (columnheader/cell). Runs in the browser in one call, so it is fast on big tables.
     */
    async readTable(tableSelector: string): Promise<Array<Record<string, string>>> {
        return Reporter.step(`Read the table ${tableSelector}`, async () =>
            browser.execute((selector: string) => {
                const table = document.querySelector(selector)
                if (!table) {
                    throw new Error(`No table matches ${selector}`)
                }
                const headers = Array.from(table.querySelectorAll('th, [role=columnheader]'))
                    .map((cell) => (cell.textContent ?? '').trim())
                const bodyRows = table.querySelectorAll('tbody tr')
                const rows = bodyRows.length > 0
                    ? Array.from(bodyRows)
                    : Array.from(table.querySelectorAll('[role=row]')).filter((row) => !row.querySelector('[role=columnheader]'))
                return rows.map((row) => {
                    const cells = Array.from(row.querySelectorAll('td, [role=cell], [role=gridcell]'))
                    const mapped: Record<string, string> = {}
                    headers.forEach((header, i) => {
                        if (cells[i]) {
                            mapped[header] = (cells[i].textContent ?? '').trim()
                        }
                    })
                    return mapped
                })
            }, tableSelector))
    },

    /**
     * On pages with infinite scroll, keeps scrolling to the last item until no new items load,
     * then returns the number of items. Stops after maxRounds as a safety limit.
     */
    async scrollUntilNoNewItems(itemSelector: string, maxRounds = 20): Promise<number> {
        return Reporter.step('Scroll until no new items load', async () => {
            let previous = -1
            let current = await $$(itemSelector).length
            for (let round = 0; round < maxRounds && current !== previous; round++) {
                previous = current
                await $$(itemSelector)[current - 1].scrollIntoView()
                await browser.waitUntil(async () => (await $$(itemSelector).length) > previous, { timeout: 2_000 })
                    .catch(() => undefined)
                current = await $$(itemSelector).length
            }
            return current
        })
    },

    // ------------------------------------------------------------------------------------------
    // Dialogs (alert, confirm, prompt)
    // ------------------------------------------------------------------------------------------

    /** Runs the action, waits for the browser dialog it opens, accepts it and returns its message. */
    async acceptDialog(action: () => Promise<void>): Promise<string> {
        return Reporter.step('Accept the dialog opened by the action', async () => {
            await action()
            await browser.waitUntil(async () => browser.isAlertOpen(), { timeoutMsg: 'No dialog was opened' })
            const message = await browser.getAlertText()
            await browser.acceptAlert()
            return message
        })
    },

    /** Runs the action and dismisses (cancels) the dialog it opens. */
    async dismissDialog(action: () => Promise<void>): Promise<void> {
        await Reporter.step('Dismiss the dialog opened by the action', async () => {
            await action()
            await browser.waitUntil(async () => browser.isAlertOpen(), { timeoutMsg: 'No dialog was opened' })
            await browser.dismissAlert()
        })
    },

    /** Runs the action, types the answer into the prompt it opens and accepts it. */
    async answerPrompt(action: () => Promise<void>, answer: string): Promise<void> {
        await Reporter.step(`Answer the prompt with '${answer}'`, async () => {
            await action()
            await browser.waitUntil(async () => browser.isAlertOpen(), { timeoutMsg: 'No prompt was opened' })
            await browser.sendAlertText(answer)
            await browser.acceptAlert()
        })
    },

    // ------------------------------------------------------------------------------------------
    // Tabs, frames and navigation
    // ------------------------------------------------------------------------------------------

    /** Clicks a link or button that opens a new tab, switches to the tab and returns its handle. */
    async clickAndSwitchToNewTab(element: ElementLike): Promise<string> {
        return Reporter.step('Click and switch to the new tab', async () => {
            const before = await browser.getWindowHandles()
            await element.click()
            await browser.waitUntil(async () => (await browser.getWindowHandles()).length > before.length,
                { timeoutMsg: 'No new tab was opened' })
            const handle = (await browser.getWindowHandles()).find((h) => !before.includes(h))!
            await browser.switchToWindow(handle)
            return handle
        })
    },

    /** Switches to an open tab whose title or URL matches. */
    async switchToTab(titleOrUrl: string | RegExp): Promise<void> {
        await Reporter.step(`Switch to the tab matching ${titleOrUrl}`, async () => {
            await browser.switchWindow(titleOrUrl)
        })
    },

    /** Runs the body inside an iframe and always switches back to the main page afterwards. */
    async withinFrame<T>(frame: ElementLike, body: () => Promise<T>): Promise<T> {
        return Reporter.step('Work inside the iframe', async () => {
            await browser.switchFrame(await frame.getElement())
            try {
                return await body()
            } finally {
                await browser.switchFrame(null)
            }
        })
    },

    /** Clicks and waits until the URL contains the given part. */
    async clickAndWaitForUrl(element: ElementLike, urlPart: string): Promise<void> {
        await Reporter.step(`Click and wait for a URL containing '${urlPart}'`, async () => {
            await element.click()
            await WebActions.waitForUrlContaining(urlPart)
        })
    },

    async waitForUrlContaining(urlPart: string, timeout = Configuration.timeoutMs()): Promise<void> {
        await browser.waitUntil(async () => (await browser.getUrl()).includes(urlPart),
            { timeout, timeoutMsg: `URL never contained '${urlPart}'` })
    },

    // ------------------------------------------------------------------------------------------
    // Network: check the UI and the API together, or control what the UI receives
    // ------------------------------------------------------------------------------------------

    /** Clicks and returns the first network call whose URL matches the pattern (for example '**\/api/cart'). */
    async clickAndWaitForResponse(element: ElementLike, urlPattern: string): Promise<NetworkCall> {
        return Reporter.step(`Click and wait for a response from ${urlPattern}`, async () => {
            const mock = await browser.mock(urlPattern)
            await element.click()
            await browser.waitUntil(async () => mock.calls.length > 0,
                { timeoutMsg: `No response from ${urlPattern}` })
            const call = mock.calls[0]
            await mock.restore()
            return { method: call.request.method, url: call.response.url, status: call.response.status }
        })
    },

    /**
     * Answers every request matching the pattern with the given status and JSON body, without reaching
     * the real server. For error states (500, empty lists) that are hard to produce on a real environment.
     */
    async mockJsonResponse(urlPattern: string, statusCode: number, body: Record<string, unknown> | unknown[]): Promise<void> {
        await Reporter.step(`Mock ${urlPattern} with status ${statusCode}`, async () => {
            const mock = await browser.mock(urlPattern)
            mock.respond(JSON.stringify(body), { statusCode, headers: { 'Content-Type': 'application/json' } })
        })
    },

    /** Blocks requests matching the patterns, for example ads, analytics or large images. */
    async blockRequests(...urlPatterns: string[]): Promise<void> {
        await Reporter.step(`Block requests to ${urlPatterns.join(', ')}`, async () => {
            for (const pattern of urlPatterns) {
                const mock = await browser.mock(pattern)
                mock.abort()
            }
        })
    },

    /** Removes every mock, so the next test talks to the real server again. */
    async restoreNetwork(): Promise<void> {
        await browser.mockRestoreAll()
    },

    /** Simulates a slow connection, for example 'Regular3G', to test loading states and timeouts. */
    async throttleNetwork(profile: 'offline' | 'GPRS' | 'Regular2G' | 'Good2G' | 'Regular3G' | 'Good3G' | 'Regular4G' | 'DSL' | 'WiFi' | 'online'): Promise<void> {
        await Reporter.step(`Throttle the network to ${profile}`, async () => {
            await browser.throttleNetwork(profile)
        })
    },

    // ------------------------------------------------------------------------------------------
    // Waiting for a state
    // ------------------------------------------------------------------------------------------

    /** Waits until the element is hidden or removed, for example a loading spinner or an overlay. */
    async waitUntilHidden(element: ElementLike, timeout = Configuration.timeoutMs()): Promise<void> {
        await element.waitForDisplayed({ timeout, reverse: true })
    },

    /** Waits until the element is visible, with a timeout chosen for this one call. */
    async waitUntilVisible(element: ElementLike, timeout = Configuration.timeoutMs()): Promise<void> {
        await element.waitForDisplayed({ timeout })
    },

    /** Waits until the element's text equals the expected text, for example a status label. */
    async waitForText(element: ElementLike, expected: string, timeout = Configuration.timeoutMs()): Promise<void> {
        await browser.waitUntil(async () => (await element.getText()).trim() === expected,
            { timeout, timeoutMsg: `Text never became '${expected}'` })
    },

    // ------------------------------------------------------------------------------------------
    // Session
    // ------------------------------------------------------------------------------------------

    /** Saves the cookies to a file, so other tests can start signed in and skip the login screen. */
    async saveCookies(file: string): Promise<void> {
        await Reporter.step(`Save the session cookies to ${path.basename(file)}`, async () => {
            fs.mkdirSync(path.dirname(file), { recursive: true })
            fs.writeFileSync(file, JSON.stringify(await browser.getCookies(), null, 2))
        })
    },

    /** Loads cookies saved with saveCookies and reloads the page, so the session is active. */
    async restoreCookies(file: string): Promise<void> {
        await Reporter.step(`Restore the session cookies from ${path.basename(file)}`, async () => {
            const cookies = JSON.parse(fs.readFileSync(file, 'utf8'))
            await browser.setCookies(cookies)
            await browser.refresh()
        })
    },

    /** Clears cookies, localStorage and sessionStorage, so the page behaves like a first visit. */
    async clearSession(): Promise<void> {
        await Reporter.step('Clear cookies and storage', async () => {
            await browser.deleteAllCookies()
            // On about:blank or data: (a fresh session) storage is not accessible and there is nothing to clear
            await browser.execute(() => {
                try {
                    localStorage.clear()
                    sessionStorage.clear()
                } catch {
                    // no storage on this document
                }
            })
        })
    },

    /** Returns the cookie with the name, for example to check its Secure and HttpOnly flags. */
    async getCookie(name: string): Promise<Cookie | undefined> {
        const [cookie] = await browser.getCookies({ name })
        return cookie
    },

    /** Writes a value straight into localStorage, for example a feature flag or a saved cart. */
    async setLocalStorage(key: string, value: string): Promise<void> {
        await browser.execute((k: string, v: string) => localStorage.setItem(k, v), key, value)
    },

    async getLocalStorage(key: string): Promise<string | null> {
        return browser.execute((k: string) => localStorage.getItem(k), key)
    },

    // ------------------------------------------------------------------------------------------
    // Evidence for the report
    // ------------------------------------------------------------------------------------------

    takeScreenshot: (name: string) => Reporter.screenshot(name),

    takeElementScreenshot: async (element: ElementLike, name: string) =>
        Reporter.elementScreenshot(await element.getElement(), name),

    // ------------------------------------------------------------------------------------------
    // Quality checks that work on any page
    // ------------------------------------------------------------------------------------------

    /**
     * Starts recording every network call (status and URL). Call it before the actions and read
     * `failedRequests()` at the end: it returns the calls with status 400 or above.
     * Pass a pattern to watch only your own site, for example 'https://www.saucedemo.com/**',
     * so third-party trackers do not fail the test.
     */
    async startRecordingNetwork(urlPattern = '**'): Promise<{ failedRequests: () => NetworkCall[] }> {
        const mock = await browser.mock(urlPattern)
        return {
            failedRequests: () => mock.calls
                .filter((call) => call.response.status >= 400)
                .map((call) => ({ method: call.request.method, url: call.response.url, status: call.response.status })),
        }
    },

    /**
     * Opens the URL and returns how long the page took to load in milliseconds, from the browser's
     * Navigation Timing data. For simple performance thresholds in a functional suite.
     */
    async measurePageLoad(url: string): Promise<number> {
        return Reporter.step(`Measure the load time of ${url}`, async () => {
            await browser.url(url)
            await browser.waitUntil(async () => browser.execute(() => {
                const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
                return !!nav && nav.loadEventEnd > 0
            }))
            const millis = await browser.execute(() => {
                const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
                return nav.loadEventEnd - nav.startTime
            })
            Reporter.attachText(`Load time of ${url}`, `${Math.round(millis)} ms`)
            return millis
        })
    },

    /** Lists images on the page that failed to load (naturalWidth 0), a cheap broken-image check. */
    async findBrokenImages(): Promise<string[]> {
        return browser.execute(() => Array.from(document.images)
            .filter((img) => img.complete && img.naturalWidth === 0)
            .map((img) => img.currentSrc || img.src))
    },

    /**
     * Checks every link on the page with an HTTP request and returns the broken ones (status 400+ or no
     * answer). Duplicates are removed and the requests run in parallel. The answer to "validate 100 links".
     */
    async findBrokenLinks(): Promise<string[]> {
        return Reporter.step('Check every link on the page', async () => {
            const hrefs = await browser.execute(() => Array.from(document.querySelectorAll('a[href]'))
                .map((a) => (a as HTMLAnchorElement).href)
                .filter((href) => href.startsWith('http')))
            const unique = [...new Set(hrefs)]
            const broken: string[] = []
            await Promise.all(unique.map(async (url) => {
                try {
                    let response = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(10_000) })
                    if (response.status === 405) {
                        response = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(10_000) })
                    }
                    if (response.status >= 400) {
                        broken.push(`${response.status} ${url}`)
                    }
                } catch {
                    broken.push(`UNREACHABLE ${url}`)
                }
            }))
            Reporter.attachText('Link check', `Checked ${unique.length} links\n${broken.join('\n') || 'No broken links'}`)
            return broken
        })
    },
}

/** Where downloaded files go, for tests that check a download. */
export const DOWNLOADS_DIR = path.join(REPORTS_DIR, 'downloads')
