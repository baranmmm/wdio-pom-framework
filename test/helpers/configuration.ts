import fs from 'node:fs'
import path from 'node:path'

/**
 * Single place to read settings from (the TypeScript twin of ConfigurationReader in the Java framework).
 * Lookup order: environment variable, then the .env file, then the built-in default below.
 * process.loadEnvFile never overrides a variable that is already set, which gives exactly that order.
 */
export const ROOT = path.resolve(import.meta.dirname, '../..')
export const REPORTS_DIR = path.join(ROOT, 'reports')

const envFile = path.join(ROOT, '.env')
if (fs.existsSync(envFile)) {
    process.loadEnvFile(envFile)
}

/** Android package of the Sauce Labs My Demo App, used for resource-id selectors. */
export const ANDROID_PACKAGE = 'com.saucelabs.mydemoapp.android'

/** Bundle id of the Sauce Labs My Demo App on iOS. */
export const IOS_BUNDLE_ID = 'com.saucelabs.mydemo.app.ios'

export const Configuration = {
    webBaseUrl: () => get('WEB_BASE_URL', 'https://www.saucedemo.com'),
    webBrowser: () => get('WEB_BROWSER', 'chrome'),
    headless: () => bool('HEADLESS', false),
    /** Sauce Demo uses one shared password for all its test users. */
    webPassword: () => get('WEB_PASSWORD', 'secret_sauce'),

    apiBaseUrl: () => get('API_BASE_URL', 'https://petstore.swagger.io/v2/'),

    timeoutMs: () => Number(get('TIMEOUT_MS', '15000')),

    /** How many times a failed test is run again before it counts as failed. 0 turns retries off. */
    retries: (): number => {
        const retries = Number(get('TEST_RETRIES', '1'))
        if (!Number.isInteger(retries) || retries < 0) {
            throw new Error(`TEST_RETRIES must be 0 or more, but is ${retries}`)
        }
        return retries
    },

    androidUdid: () => optional('ANDROID_UDID'),
    androidPlatformVersion: () => optional('ANDROID_PLATFORM_VERSION'),
    androidApp: () => resolveApp('ANDROID_APP', ['.apk']),

    iosDeviceName: () => get('IOS_DEVICE_NAME', 'iPhone 16'),
    iosPlatformVersion: () => optional('IOS_PLATFORM_VERSION'),
    iosApp: () => resolveApp('IOS_APP', ['.app', '.zip']),

    noReset: () => bool('NO_RESET', false),
}

/** Returns the value of the variable, or the default when it is missing or blank. */
function get(name: string, fallback: string): string {
    const value = process.env[name]
    return value !== undefined && value.trim() !== '' ? value.trim() : fallback
}

function optional(name: string): string | undefined {
    const value = process.env[name]
    return value !== undefined && value.trim() !== '' ? value.trim() : undefined
}

function bool(name: string, fallback: boolean): boolean {
    const value = optional(name)
    return value === undefined ? fallback : ['1', 'true', 'yes'].includes(value.toLowerCase())
}

/**
 * Finds the app under test: the path in the variable if it is set, otherwise the newest file in ./apps
 * with one of the extensions. Returns undefined when there is none, so the config can explain what to do.
 */
function resolveApp(variable: string, extensions: string[]): string | undefined {
    const fromEnv = optional(variable)
    if (fromEnv) {
        const file = path.resolve(ROOT, fromEnv)
        if (!fs.existsSync(file)) {
            throw new Error(`${variable} points to a missing file: ${file}`)
        }
        return file
    }
    const dir = path.join(ROOT, 'apps')
    if (!fs.existsSync(dir)) {
        return undefined
    }
    return fs.readdirSync(dir)
        .filter((name) => extensions.some((ext) => name.toLowerCase().endsWith(ext)))
        .filter((name) => !name.toLowerCase().includes('androidtest'))
        .map((name) => path.join(dir, name))
        .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0]
}
