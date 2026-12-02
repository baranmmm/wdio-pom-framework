import { ANDROID_PACKAGE, Configuration } from '../test/helpers/configuration.js'
import { sharedConfig } from './wdio.shared.conf.js'

const app = Configuration.androidApp()
if (!app) {
    throw new Error('No Android app found. Run "npm run download:android-app" or set ANDROID_APP in .env')
}

/**
 * Android on an emulator or a real device with UiAutomator2. The Appium service starts the Appium server
 * from node_modules, so no global install is needed. One device means one test at a time.
 */
export const config: WebdriverIO.Config = {
    ...sharedConfig,
    specs: ['../test/specs/mobile/**/*.spec.ts'],
    maxInstances: 1,
    port: 4723,
    services: [
        ['appium', {
            command: 'appium',
            args: { relaxedSecurity: true, log: './reports/appium.log' },
        }],
    ],
    capabilities: [{
        platformName: 'Android',
        'appium:automationName': 'UiAutomator2',
        'appium:app': app,
        'appium:appPackage': ANDROID_PACKAGE,
        'appium:appWaitActivity': 'com.saucelabs.mydemoapp.android.view.activities.*',
        ...(Configuration.androidUdid() ? { 'appium:udid': Configuration.androidUdid() } : {}),
        ...(Configuration.androidPlatformVersion() ? { 'appium:platformVersion': Configuration.androidPlatformVersion() } : {}),
        // Permissions are granted at install, so no system popup blocks the first screen
        'appium:autoGrantPermissions': true,
        // false: every session starts with a clean app (empty cart, logged out). true: faster local debugging
        'appium:noReset': Configuration.noReset(),
        'appium:newCommandTimeout': 240,
        'appium:uiautomator2ServerInstallTimeout': 120_000,
        'appium:adbExecTimeout': 60_000,
    }],
}
