import { BaseScreen } from './base.screen.js'
import { byAndroidId, byIosText, onPlatform } from '../helpers/selectors.js'
import { MobileActions } from '../helpers/mobile-actions.js'
import { WebActions } from '../helpers/web-actions.js'

export class ReviewOrderScreen extends BaseScreen {
    private get placeOrderButton() {
        return $(onPlatform({ android: byAndroidId('paymentBtn'), ios: byIosText('Place Order') }))
    }

    private get totalLabel() {
        // Android only for now. TODO verify on iOS: find the total label with Appium Inspector
        return $(byAndroidId('totalAmountTV'))
    }

    protected get screenReady() {
        return $(onPlatform({ android: byAndroidId('placeOrderRV'), ios: byIosText('Review your order') }))
    }

    async total(): Promise<number> {
        await MobileActions.scrollUntilVisible(this.totalLabel)
        return WebActions.parsePrice(await this.totalLabel.getText())
    }

    async placeOrder(): Promise<void> {
        await MobileActions.scrollUntilVisible(this.placeOrderButton)
        await MobileActions.tap(this.placeOrderButton, 'Place Order')
    }
}

export const reviewOrderScreen = new ReviewOrderScreen()
