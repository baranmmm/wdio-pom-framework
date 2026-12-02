import { BaseScreen } from './base.screen.js'
import { byA11y, byAndroidId, byIosPredicate, onPlatform } from '../helpers/selectors.js'
import { MobileActions } from '../helpers/mobile-actions.js'
import { WebActions } from '../helpers/web-actions.js'

export class CartScreen extends BaseScreen {
    private get proceedButton() {
        return $(onPlatform({ android: byAndroidId('cartBt'), ios: byA11y('ProceedToCheckout') }))
    }

    /** "1 Items", "3 Items" ... */
    private get itemCountLabel() {
        return $(onPlatform({ android: byAndroidId('itemsTV'), ios: byIosPredicate('label ENDSWITH " Items"') }))
    }

    private get totalLabel() {
        // TODO verify on iOS: the total has no identifier in the storyboard, it is the label starting with "$"
        return $(onPlatform({ android: byAndroidId('totalPriceTV'), ios: byIosPredicate('label BEGINSWITH "$"') }))
    }

    private get emptyCartTitle() {
        return $(onPlatform({ android: byAndroidId('noItemTitleTV'), ios: byIosPredicate('label == "No Items"') }))
    }

    private get firstRemoveButton() {
        // TODO verify on iOS: the remove button has no identifier, it is the first "Remove Item" button
        return $(onPlatform({ android: byAndroidId('removeBt'), ios: byIosPredicate('label == "Remove Item"') }))
    }

    protected get screenReady() {
        return $(onPlatform({ android: byAndroidId('productTV'), ios: byA11y('Cart-screen') }))
    }

    async itemCount(): Promise<number> {
        if (await this.emptyCartTitle.isDisplayed()) {
            return 0
        }
        return Number.parseInt(await this.itemCountLabel.getText(), 10)
    }

    async total(): Promise<number> {
        return WebActions.parsePrice(await this.totalLabel.getText())
    }

    async removeFirstItem(): Promise<void> {
        await MobileActions.tap(this.firstRemoveButton, 'Remove Item')
    }

    async isEmpty(): Promise<boolean> {
        return this.emptyCartTitle.isDisplayed()
    }

    async proceedToCheckout(): Promise<void> {
        await MobileActions.scrollUntilVisible(this.proceedButton)
        await MobileActions.tap(this.proceedButton, 'Proceed To Checkout')
    }
}

export const cartScreen = new CartScreen()
