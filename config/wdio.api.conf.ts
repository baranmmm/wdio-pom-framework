import { sharedConfig } from './wdio.shared.conf.js'

/**
 * API tests run through the same runner and reporter as the UI tests, so all results end up in one
 * Allure report. They still need a session, so a headless Chrome is started; it is never used.
 */
export const config: WebdriverIO.Config = {
    ...sharedConfig,
    specs: ['../test/specs/api/**/*.spec.ts'],
    maxInstances: 2,
    capabilities: [{
        browserName: 'chrome',
        'goog:chromeOptions': { args: ['--headless=new'] },
    }],
    // No screenshot for API failures: the request and response are already attached
    afterTest: undefined,
}
