import { Configuration } from './configuration.js'

/**
 * Custom commands added to every element, registered in the `before` hook of the shared config.
 * They read like built-in commands in page objects: await this.loginButton.safeClick()
 */
export function registerCustomCommands(): void {
    /** Waits until the element is clickable, scrolls to it on the web, then clicks. */
    browser.addCommand<true>('safeClick', async function (this: WebdriverIO.Element) {
        await this.waitForDisplayed({ timeout: Configuration.timeoutMs() })
        if (!browser.isMobile) {
            await this.scrollIntoView({ block: 'center' })
            await this.waitForClickable({ timeout: Configuration.timeoutMs() })
        }
        await this.click()
    }, { attachToElement: true })

    /** Clears the field and types the value. On mobile it also hides the keyboard so it does not cover the next field. */
    browser.addCommand<true>('clearAndType', async function (this: WebdriverIO.Element, value: string) {
        await this.waitForDisplayed({ timeout: Configuration.timeoutMs() })
        await this.clearValue()
        await this.setValue(value)
        if (browser.isMobile && await browser.isKeyboardShown()) {
            await browser.hideKeyboard().catch(() => undefined)
        }
    }, { attachToElement: true })

    /** Returns the trimmed text, or '' when the element is not there. Useful for optional labels. */
    browser.addCommand<true>('textOrEmpty', async function (this: WebdriverIO.Element) {
        return (await this.isExisting()) ? (await this.getText()).trim() : ''
    }, { attachToElement: true })
}

declare global {
    namespace WebdriverIO {
        interface Element {
            safeClick: () => Promise<void>
            clearAndType: (value: string) => Promise<void>
            textOrEmpty: () => Promise<string>
        }
    }
}
