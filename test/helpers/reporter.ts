import fs from 'node:fs'
import path from 'node:path'
import { addAttachment, step as allureStep } from '@wdio/allure-reporter'
import { REPORTS_DIR } from './configuration.js'

/**
 * Report helpers: named steps and attachments that show up in the Allure report and in the console.
 * `step` is the WebdriverIO equivalent of the @Step annotation in the Java framework.
 */
export const Reporter = {
    /** Runs the body as a named step. The step is marked failed in the report if the body throws. */
    async step<T>(name: string, body: () => Promise<T>): Promise<T> {
        console.log(`  [step] ${name}`)
        return allureStep(name, async () => body())
    },

    attachText(name: string, text: string): void {
        addAttachment(name, text, 'text/plain')
    },

    attachJson(name: string, data: unknown): void {
        addAttachment(name, JSON.stringify(data, null, 2), 'application/json')
    },

    /**
     * Takes a screenshot of the whole screen (browser or device), saves it under reports/screenshots
     * and attaches it to the report. Returns the file path.
     */
    async screenshot(name: string): Promise<string> {
        const file = path.join(REPORTS_DIR, 'screenshots', `${safeName(name)}-${timestamp()}.png`)
        fs.mkdirSync(path.dirname(file), { recursive: true })
        const image = await browser.saveScreenshot(file)
        addAttachment(name, image, 'image/png')
        return file
    },

    /** Screenshot of one element only, for example a form with a validation error. */
    async elementScreenshot(element: WebdriverIO.Element, name: string): Promise<string> {
        const file = path.join(REPORTS_DIR, 'screenshots', `${safeName(name)}-${timestamp()}.png`)
        fs.mkdirSync(path.dirname(file), { recursive: true })
        const image = await element.saveScreenshot(file)
        addAttachment(name, image, 'image/png')
        return file
    },

    /** Attaches the page HTML (web) or the native element tree (mobile): very useful when a locator fails. */
    async pageSource(name: string): Promise<void> {
        const source = await browser.getPageSource()
        addAttachment(name, source, browser.isMobile ? 'application/xml' : 'text/html')
    },
}

export function safeName(name: string): string {
    return name.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 120)
}

export function timestamp(): string {
    return new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 17)
}
