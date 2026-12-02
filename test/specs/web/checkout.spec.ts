import { expect } from '@wdio/globals'
import { WEB_TAX_RATE, WebProducts, WebUsers } from '../../data/test-data.js'
import { cartPage } from '../../pageobjects/cart.page.js'
import { checkoutCompletePage } from '../../pageobjects/checkout-complete.page.js'
import { checkoutInfoPage } from '../../pageobjects/checkout-info.page.js'
import { checkoutOverviewPage } from '../../pageobjects/checkout-overview.page.js'
import { inventoryPage } from '../../pageobjects/inventory.page.js'
import { loginPage } from '../../pageobjects/login.page.js'
import { WebActions } from '../../helpers/web-actions.js'

const roundToCents = (value: number) => Math.round(value * 100) / 100

describe('Web: Checkout', () => {
    beforeEach(async () => {
        await WebActions.clearSession()
        await loginPage.open()
        await loginPage.login(WebUsers.standard)
        await inventoryPage.waitForLoaded()
    })

    it('completes an order with correct totals @smoke', async () => {
        const products = [WebProducts.backpack, WebProducts.fleeceJacket]

        // Add two products and open the cart
        await inventoryPage.addToCart(...products.map((p) => p.name))
        await inventoryPage.header.openCart()
        await cartPage.waitForLoaded()
        expect(await cartPage.itemNames()).toEqual(products.map((p) => p.name))

        // Enter the customer details
        await cartPage.checkout()
        await checkoutInfoPage.waitForLoaded()
        await checkoutInfoPage.fillAndContinue({ firstName: 'Mehmet', lastName: 'Tester', postalCode: 'ME14 1AA' })

        // Item total = sum of the prices, tax = 8%, total = item total + tax (checked to the cent)
        await checkoutOverviewPage.waitForLoaded()
        const totals = await checkoutOverviewPage.totals()
        const expectedItemTotal = roundToCents(products.reduce((sum, p) => sum + p.price, 0))
        expect(totals.itemTotal).toBe(expectedItemTotal)
        expect(totals.tax).toBe(roundToCents(expectedItemTotal * WEB_TAX_RATE))
        expect(totals.total).toBe(roundToCents(totals.itemTotal + totals.tax))

        // Finish the order
        await checkoutOverviewPage.finish()
        await checkoutCompletePage.waitForLoaded()
        expect(await checkoutCompletePage.headerText()).toBe('Thank you for your order!')
        expect(await inventoryPage.header.cartCount()).toBe(0)
    })

    it('does not continue without a postal code', async () => {
        await inventoryPage.addToCart(WebProducts.onesie.name)
        await inventoryPage.header.openCart()
        await cartPage.checkout()
        await checkoutInfoPage.waitForLoaded()

        await checkoutInfoPage.fillAndContinue({ firstName: 'Mehmet', lastName: 'Tester', postalCode: '' })

        expect(await checkoutInfoPage.errorText()).toBe('Error: Postal Code is required')
    })
})
