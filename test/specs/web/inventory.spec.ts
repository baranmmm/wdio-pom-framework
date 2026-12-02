import { expect } from '@wdio/globals'
import { WebProducts, WebUsers } from '../../data/test-data.js'
import { inventoryPage } from '../../pageobjects/inventory.page.js'
import { loginPage } from '../../pageobjects/login.page.js'
import { WebActions } from '../../helpers/web-actions.js'

describe('Web: Product list', () => {
    beforeEach(async () => {
        await WebActions.clearSession()
        await loginPage.open()
        await loginPage.login(WebUsers.standard)
        await inventoryPage.waitForLoaded()
    })

    it('sorts by price, low to high', async () => {
        await inventoryPage.sortBy('lohi')

        // Compare with a sorted copy instead of hard-coded prices, so a new product does not break the test
        const prices = await inventoryPage.productPrices()
        expect(prices).toEqual([...prices].sort((a, b) => a - b))
    })

    it('sorts by price, high to low', async () => {
        await inventoryPage.sortBy('hilo')

        const prices = await inventoryPage.productPrices()
        expect(prices).toEqual([...prices].sort((a, b) => b - a))
    })

    it('sorts by name, Z to A', async () => {
        await inventoryPage.sortBy('za')

        const names = await inventoryPage.productNames()
        expect(names).toEqual([...names].sort((a, b) => b.localeCompare(a)))
    })

    it('updates the cart badge when products are added and removed', async () => {
        // Add two products
        await inventoryPage.addToCart(WebProducts.backpack.name, WebProducts.bikeLight.name)
        expect(await inventoryPage.header.cartCount()).toBe(2)
        expect(await inventoryPage.isInCart(WebProducts.backpack.name)).toBe(true)

        // Remove one of them
        await inventoryPage.removeFromCart(WebProducts.backpack.name)
        expect(await inventoryPage.header.cartCount()).toBe(1)
        expect(await inventoryPage.isInCart(WebProducts.backpack.name)).toBe(false)
    })

    it('keeps the cart after a page reload', async () => {
        await inventoryPage.addToCart(WebProducts.onesie.name)

        // The cart is kept in localStorage, so it must survive a reload
        await browser.refresh()
        await inventoryPage.waitForLoaded()
        expect(await inventoryPage.header.cartCount()).toBe(1)
    })
})
