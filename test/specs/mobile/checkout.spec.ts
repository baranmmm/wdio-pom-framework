import { expect } from '@wdio/globals'
import { aPaymentCard, aShippingAddress, MobileProducts, MobileUsers } from '../../data/test-data.js'
import { cartScreen } from '../../screenobjects/cart.screen.js'
import { catalogScreen } from '../../screenobjects/catalog.screen.js'
import { checkoutAddressScreen } from '../../screenobjects/checkout-address.screen.js'
import { checkoutCompleteScreen } from '../../screenobjects/checkout-complete.screen.js'
import { checkoutPaymentScreen } from '../../screenobjects/checkout-payment.screen.js'
import { loginScreen } from '../../screenobjects/login.screen.js'
import { productDetailScreen } from '../../screenobjects/product-detail.screen.js'
import { reviewOrderScreen } from '../../screenobjects/review-order.screen.js'
import { MobileActions } from '../../helpers/mobile-actions.js'

/** Runs on Android and iOS: the screen objects choose the selectors for the platform. */
describe('Mobile: Checkout', () => {
    beforeEach(async () => {
        await MobileActions.resetApp()
        await catalogScreen.waitForShown()
    })

    it('places an order as a logged-in user @smoke', async () => {
        const product = MobileProducts.backpack

        // Open the product and add it to the cart
        await catalogScreen.openProduct(product.name)
        await productDetailScreen.waitForShown()
        expect(await productDetailScreen.price()).toBe(product.price)
        await productDetailScreen.addToCart()
        expect(await productDetailScreen.header.cartCount()).toBe(1)

        // The cart shows one item at the product's price
        await productDetailScreen.header.openCart()
        await cartScreen.waitForShown()
        expect(await cartScreen.itemCount()).toBe(1)
        expect(await cartScreen.total()).toBe(product.price)

        // Checkout asks for a login first
        await cartScreen.proceedToCheckout()
        await loginScreen.waitForShown()
        await loginScreen.login(MobileUsers.standard.username, MobileUsers.standard.password)

        // Shipping address and payment
        await checkoutAddressScreen.waitForShown()
        await checkoutAddressScreen.fillAndContinue(aShippingAddress())
        await checkoutPaymentScreen.waitForShown()
        await checkoutPaymentScreen.fillAndContinue(aPaymentCard())

        // Review shows a total that includes delivery, so it is more than the item price (Android only for now)
        await reviewOrderScreen.waitForShown()
        if (driver.isAndroid) {
            expect(await reviewOrderScreen.total()).toBeGreaterThan(product.price)
        }
        await reviewOrderScreen.placeOrder()

        // Order confirmed
        await checkoutCompleteScreen.waitForShown()
        await MobileActions.takeScreenshot('Order complete')
    })
})
