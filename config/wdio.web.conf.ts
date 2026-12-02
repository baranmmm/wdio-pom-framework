import { Configuration } from '../test/helpers/configuration.js'
import { sharedConfig } from './wdio.shared.conf.js'

const headless = Configuration.headless()
const browserName = Configuration.webBrowser()

/** Browser options per browser, so WEB_BROWSER=firefox or edge works without editing this file. */
function capabilityFor(name: string): WebdriverIO.Capabilities {
    switch (name) {
        case 'firefox':
            return {
                browserName: 'firefox',
                'moz:firefoxOptions': { args: headless ? ['-headless'] : [] },
            }
        case 'edge':
        case 'MicrosoftEdge':
            return {
                browserName: 'MicrosoftEdge',
                'ms:edgeOptions': { args: headless ? ['--headless=new', '--window-size=1440,900'] : ['--window-size=1440,900'] },
            }
        default:
            return {
                browserName: 'chrome',
                'goog:chromeOptions': {
                    args: [
                        ...(headless ? ['--headless=new'] : []),
                        '--window-size=1440,900',
                        '--disable-search-engine-choice-screen',
                        // Sauce Demo uses weak demo passwords, so Chrome would show a "change your password" popup
                        '--disable-features=PasswordLeakDetection',
                    ],
                    prefs: { 'credentials_enable_service': false, 'profile.password_manager_enabled': false },
                },
            }
    }
}

export const config: WebdriverIO.Config = {
    ...sharedConfig,
    specs: ['../test/specs/web/**/*.spec.ts'],
    // Web tests are independent, so several spec files run at the same time
    maxInstances: Number(process.env.MAX_INSTANCES ?? 3),
    baseUrl: Configuration.webBaseUrl(),
    capabilities: [{
        ...capabilityFor(browserName),
        // WebDriver BiDi: needed for browser.mock (network checks) and console log capture
        webSocketUrl: true,
    }],
}
