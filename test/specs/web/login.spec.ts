import { expect } from '@wdio/globals'
import { Configuration } from '../../helpers/configuration.js'
import { WebErrors, WebUsers } from '../../data/test-data.js'
import { inventoryPage } from '../../pageobjects/inventory.page.js'
import { loginPage } from '../../pageobjects/login.page.js'
import { WebActions } from '../../helpers/web-actions.js'

describe('Web: Login', () => {
    beforeEach(async () => {
        await WebActions.clearSession()
        await loginPage.open()
    })

    it('a standard user lands on the product list @smoke', async () => {
        // Log in with a valid user
        await loginPage.login(WebUsers.standard)

        // The product list is shown with all six products
        await inventoryPage.waitForLoaded()
        expect(await inventoryPage.heading()).toBe('Products')
        expect(await inventoryPage.itemCount()).toBe(6)
        await expect(browser).toHaveUrl(expect.stringContaining('/inventory.html'))
    })

    // Data-driven: one test per row, each with its own name in the report
    const invalidLogins = [
        { case: 'locked out user', username: WebUsers.lockedOut, password: Configuration.webPassword(), error: WebErrors.lockedOut },
        { case: 'wrong password', username: WebUsers.standard, password: 'wrong_password', error: WebErrors.wrongCredentials },
        { case: 'unknown user', username: 'nobody', password: Configuration.webPassword(), error: WebErrors.wrongCredentials },
        { case: 'empty username', username: '', password: Configuration.webPassword(), error: WebErrors.usernameRequired },
        { case: 'empty password', username: WebUsers.standard, password: '', error: WebErrors.passwordRequired },
    ]

    for (const row of invalidLogins) {
        it(`shows an error for: ${row.case}`, async () => {
            await loginPage.login(row.username, row.password)

            // The user stays on the login page and sees the reason
            expect(await loginPage.errorText()).toBe(row.error)
            await expect(browser).not.toHaveUrl(expect.stringContaining('/inventory.html'))
        })
    }

    it('blocks a deep link to the product list without a session', async () => {
        // Open a protected page directly, without logging in
        await browser.url('/inventory.html')

        // The app sends the user back to login with a clear message
        await loginPage.waitForLoaded()
        expect(await loginPage.errorText()).toContain("You can only access '/inventory.html' when you are logged in")
    })

    it('reuses a saved session so the login screen is skipped', async () => {
        // Log in once and save the session cookies
        await loginPage.login(WebUsers.standard)
        await inventoryPage.waitForLoaded()
        const cookieFile = `reports/sessions/standard-${process.pid}.json`
        await WebActions.saveCookies(cookieFile)

        // Drop the session, then restore it from the file
        await WebActions.clearSession()
        await loginPage.open()
        await WebActions.restoreCookies(cookieFile)

        // The product list opens directly
        await inventoryPage.open()
        expect(await inventoryPage.heading()).toBe('Products')
    })
})
