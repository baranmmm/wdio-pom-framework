import { expect } from '@wdio/globals'
import { Configuration } from '../../helpers/configuration.js'
import { WebProducts, WebUsers } from '../../data/test-data.js'
import { inventoryPage } from '../../pageobjects/inventory.page.js'
import { loginPage } from '../../pageobjects/login.page.js'
import { WebActions } from '../../helpers/web-actions.js'

/**
 * Checks that are not about one feature but about the page as a whole: speed, broken images,
 * failed requests and behaviour on a bad network. They show how the WebActions helpers combine.
 */
describe('Web: Page quality', () => {
    beforeEach(async () => {
        await WebActions.clearSession()
    })

    afterEach(async () => {
        await WebActions.restoreNetwork()
        await WebActions.throttleNetwork('online').catch(() => undefined)
    })

    it('loads the login page within 3 seconds', async () => {
        const millis = await WebActions.measurePageLoad(Configuration.webBaseUrl())
        expect(millis).toBeLessThan(3_000)
    })

    it('has no broken images or failed requests on the product list', async () => {
        // Record the site's own network calls from the start (third-party trackers are left out)
        const network = await WebActions.startRecordingNetwork(`${new URL(Configuration.webBaseUrl()).origin}/**`)
        await loginPage.open()
        await loginPage.login(WebUsers.standard)
        await inventoryPage.waitForLoaded()

        expect(await WebActions.findBrokenImages()).toEqual([])
        expect(network.failedRequests()).toEqual([])
    })

    it('still works when product images are blocked', async () => {
        // Simulate a CDN outage: block every image request
        await WebActions.blockRequests('**/*.jpg', '**/*.png')
        await loginPage.open()
        await loginPage.login(WebUsers.standard)
        await inventoryPage.waitForLoaded()

        // The images fail, but the shop must still be usable
        await inventoryPage.addToCart(WebProducts.backpack.name)
        expect(await inventoryPage.header.cartCount()).toBe(1)
    })

    it('can log in on a slow 3G connection', async () => {
        await WebActions.throttleNetwork('Regular3G')
        await loginPage.open()
        await loginPage.login(WebUsers.standard)

        await inventoryPage.waitForLoaded()
        expect(await inventoryPage.itemCount()).toBe(6)
    })
})
