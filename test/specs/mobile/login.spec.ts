import { expect } from '@wdio/globals'
import { MobileErrors, MobileProducts, MobileUsers } from '../../data/test-data.js'
import { cartScreen } from '../../screenobjects/cart.screen.js'
import { catalogScreen } from '../../screenobjects/catalog.screen.js'
import { checkoutAddressScreen } from '../../screenobjects/checkout-address.screen.js'
import { loginScreen } from '../../screenobjects/login.screen.js'
import { productDetailScreen } from '../../screenobjects/product-detail.screen.js'
import { MobileActions } from '../../helpers/mobile-actions.js'

/** Android only for now (excluded in wdio.ios.conf.ts): the error labels have Android resource ids. */
describe('Mobile: Login at checkout', () => {
    beforeEach(async () => {
        await MobileActions.resetApp()
        await catalogScreen.waitForShown()

        // Reach the login screen the way a shopper does: add an item and start checkout
        await catalogScreen.openProduct(MobileProducts.backpack.name)
        await productDetailScreen.waitForShown()
        await productDetailScreen.addToCart()
        await productDetailScreen.header.openCart()
        await cartScreen.waitForShown()
        await cartScreen.proceedToCheckout()
        await loginScreen.waitForShown()
    })

    it('continues to the address screen with a valid user', async () => {
        await loginScreen.login(MobileUsers.standard.username, MobileUsers.standard.password)

        await checkoutAddressScreen.waitForShown()
    })

    it('rejects a locked out user', async () => {
        await loginScreen.login(MobileUsers.lockedOut.username, MobileUsers.lockedOut.password)

        expect(await loginScreen.passwordErrorText()).toBe(MobileErrors.lockedOut)
    })

    it('asks for a username when it is empty', async () => {
        await loginScreen.login('', MobileUsers.standard.password)

        expect(await loginScreen.usernameErrorText()).toBe('Username is required')
    })
})
