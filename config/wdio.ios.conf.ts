import { Configuration, IOS_BUNDLE_ID } from '../test/helpers/configuration.js'
import { sharedConfig } from './wdio.shared.conf.js'

const app = Configuration.iosApp()
if (!app) {
    throw new Error('No iOS app found. Run "npm run download:ios-app" (simulator build) or set IOS_APP in .env')
}

/**
 * iOS on the Xcode Simulator with XCUITest. Needs macOS, Xcode and the driver:
 *   npx appium driver install xcuitest
 * The simulator build of the app needs no Apple developer account. A real iPhone needs WebDriverAgent
 * signed with your team id (appium:xcodeOrgId / appium:xcodeSigningId), see the README.
 *
 * The specs are shared with Android (test/specs/mobile): the screen objects pick iOS selectors themselves.
 */
export const config: WebdriverIO.Config = {
    ...sharedConfig,
    specs: ['../test/specs/mobile/**/*.spec.ts'],
    exclude: [
        // The login error texts are Android-specific labels, kept out of the iOS run until verified
        '../test/specs/mobile/login.spec.ts',
    ],
    maxInstances: 1,
    port: 4723,
    services: [
        ['appium', {
            command: 'appium',
            args: { relaxedSecurity: true, log: './reports/appium-ios.log' },
        }],
    ],
    capabilities: [{
        platformName: 'iOS',
        'appium:automationName': 'XCUITest',
        'appium:deviceName': Configuration.iosDeviceName(),
        ...(Configuration.iosPlatformVersion() ? { 'appium:platformVersion': Configuration.iosPlatformVersion() } : {}),
        'appium:app': app,
        'appium:bundleId': IOS_BUNDLE_ID,
        'appium:noReset': Configuration.noReset(),
        'appium:autoAcceptAlerts': true,
        'appium:newCommandTimeout': 240,
        // The first build of WebDriverAgent takes a few minutes, later runs reuse it
        'appium:wdaLaunchTimeout': 240_000,
        'appium:wdaConnectionTimeout': 240_000,
    }],
}
