import { expect } from '@wdio/globals'
import { MobileProducts } from '../../data/test-data.js'
import { cartScreen } from '../../screenobjects/cart.screen.js'
import { catalogScreen } from '../../screenobjects/catalog.screen.js'
import { productDetailScreen } from '../../screenobjects/product-detail.screen.js'
import { MobileActions } from '../../helpers/mobile-actions.js'

const roundToCents = (value: number) => Math.round(value * 100) / 100

describe('Mobile: Cart', () => {
    beforeEach(async () => {
        await MobileActions.resetApp()
        await catalogScreen.waitForShown()
    })

    it('adds several units and calculates the total', async () => {
        const product = MobileProducts.backpackRed

        // Choose a quantity of 3 on the detail screen
        await catalogScreen.openProduct(product.name)
        await productDetailScreen.waitForShown()
        await productDetailScreen.setQuantity(3)
        expect(await productDetailScreen.quantity()).toBe(3)
        await productDetailScreen.addToCart()

        // The cart counts units, and the total is quantity x price
        await productDetailScreen.header.openCart()
        await cartScreen.waitForShown()
        expect(await cartScreen.itemCount()).toBe(3)
        expect(await cartScreen.total()).toBe(roundToCents(3 * product.price))
    })

    it('is empty again after the item is removed', async () => {
        await catalogScreen.openProduct(MobileProducts.backpackOrange.name)
        await productDetailScreen.waitForShown()
        await productDetailScreen.addToCart()
        await productDetailScreen.header.openCart()
        await cartScreen.waitForShown()

        await cartScreen.removeFirstItem()

        expect(await cartScreen.isEmpty()).toBe(true)
    })

    // My Demo App keeps the cart in memory only: it is empty after a cold restart (checked by hand),
    // so the realistic check is that it survives the app going to the background.
    it('keeps the cart after the app was in the background', async () => {
        await catalogScreen.openProduct(MobileProducts.backpackRed.name)
        await productDetailScreen.waitForShown()
        await productDetailScreen.addToCart()

        await MobileActions.backgroundApp(3)
        await productDetailScreen.waitForShown()

        expect(await productDetailScreen.header.cartCount()).toBe(1)
    })
})
