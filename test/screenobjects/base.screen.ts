import type { ChainablePromiseElement } from 'webdriverio'
import { Configuration } from '../helpers/configuration.js'

/**
 * Parent of every mobile screen object. One screen class serves Android and iOS: each element getter
 * picks its selector with onPlatform(), so the test code is the same on both platforms.
 */
export abstract class BaseScreen {
    /** An element that is only visible once the screen is shown. */
    protected abstract get screenReady(): ChainablePromiseElement

    /** Waits until the screen is shown. Call it after any action that leads to this screen. */
    async waitForShown(timeout = Configuration.timeoutMs()): Promise<this> {
        await this.screenReady.waitForDisplayed({
            timeout,
            timeoutMsg: `${this.constructor.name} was not shown`,
        })
        return this
    }

    async isShown(): Promise<boolean> {
        return this.screenReady.isDisplayed()
    }
}
