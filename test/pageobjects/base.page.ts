import type { ChainablePromiseElement } from 'webdriverio'
import { Configuration } from '../helpers/configuration.js'
import { Reporter } from '../helpers/reporter.js'

/**
 * Parent of every web page object. A page knows its own path and the element that proves it has loaded,
 * so tests never wait with pauses. Element getters return fresh $() chains, so they never go stale.
 */
export abstract class BasePage {
    /** Path of the page relative to WEB_BASE_URL, for example '/inventory.html'. */
    protected abstract readonly path: string

    /** An element that is only visible once the page is ready to use. */
    protected abstract get pageReady(): ChainablePromiseElement

    /** Opens the page directly (deep link) and waits until it is ready. */
    async open(): Promise<this> {
        await Reporter.step(`Open ${this.constructor.name}`, async () => {
            await browser.url(new URL(this.path, Configuration.webBaseUrl()).toString())
        })
        return this.waitForLoaded()
    }

    /** Waits until the page is ready. Call it after any action that navigates to this page. */
    async waitForLoaded(): Promise<this> {
        await this.pageReady.waitForDisplayed({
            timeout: Configuration.timeoutMs(),
            timeoutMsg: `${this.constructor.name} did not load`,
        })
        return this
    }

    async isLoaded(): Promise<boolean> {
        return this.pageReady.isDisplayed()
    }

    async title(): Promise<string> {
        return browser.getTitle()
    }

    async currentUrl(): Promise<string> {
        return browser.getUrl()
    }
}
