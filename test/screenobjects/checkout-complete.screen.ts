import { BaseScreen } from './base.screen.js'
import { byA11y, byAndroidId, onPlatform } from '../helpers/selectors.js'
import { MobileActions } from '../helpers/mobile-actions.js'

export class CheckoutCompleteScreen extends BaseScreen {
    private get continueShoppingButton() {
        return $(onPlatform({ android: byAndroidId('shoopingBt'), ios: byA11y('ContinueShopping') }))
    }

    protected get screenReady() {
        return $(onPlatform({ android: byAndroidId('completeTV'), ios: byA11y('CheckoutComplete-screen') }))
    }

    async continueShopping(): Promise<void> {
        await MobileActions.tap(this.continueShoppingButton, 'Continue Shopping')
    }
}

export const checkoutCompleteScreen = new CheckoutCompleteScreen()
