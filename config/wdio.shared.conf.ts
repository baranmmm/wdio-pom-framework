import path from 'node:path'
import { Configuration, REPORTS_DIR, ROOT } from '../test/helpers/configuration.js'
import { Reporter, safeName } from '../test/helpers/reporter.js'
import { registerCustomCommands } from '../test/helpers/custom-commands.js'

/**
 * Settings shared by every platform. wdio.web, wdio.android, wdio.ios and wdio.api spread this
 * object and only add their own specs and capabilities.
 */
export const sharedConfig: WebdriverIO.Config = {
    runner: 'local',
    tsConfigPath: path.join(ROOT, 'tsconfig.json'),

    specs: [],
    maxInstances: 1,
    capabilities: [],

    logLevel: 'warn',
    bail: 0,
    waitforTimeout: Configuration.timeoutMs(),
    connectionRetryTimeout: 120_000,
    connectionRetryCount: 2,

    framework: 'mocha',
    mochaOpts: {
        ui: 'bdd',
        timeout: 120_000,
        // A failed test runs again (TEST_RETRIES, default 1), the twin of RetryListener in the Java framework.
        // A test that passes on the second try is still visible in the report as retried, so flakiness is not hidden.
        retries: Configuration.retries(),
    },
    // Runs a whole spec file again if it fails before any test starts, for example an emulator that was not ready
    specFileRetries: 0,

    reporters: [
        'spec',
        ['allure', {
            outputDir: path.join(REPORTS_DIR, 'allure-results'),
            disableWebdriverStepsReporting: true,
            disableWebdriverScreenshotsReporting: true,
            addConsoleLogs: true,
        }],
    ],

    before() {
        registerCustomCommands()
    },

    /** On failure: screenshot plus page source (HTML on the web, element tree on mobile), the twin of UiTestBase. */
    async afterTest(test, _context, { passed }) {
        if (passed) {
            return
        }
        const name = safeName(`${test.parent} ${test.title}`)
        await Reporter.screenshot(`FAILED ${name}`).catch((error) => console.warn('Could not take a screenshot', error))
        await Reporter.pageSource(`Page source ${name}`).catch(() => undefined)
    },
}
