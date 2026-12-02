import { BaseScreen } from './base.screen.js'
import { byA11y, byAndroidId, byIosPredicate, byIosText, onPlatform } from '../helpers/selectors.js'
import type { PaymentCard } from '../data/test-data.js'
import { MobileActions } from '../helpers/mobile-actions.js'

/** iOS text field found by its placeholder, because the payment fields have no identifiers. */
const iosFieldWithPlaceholder = (placeholder: string) =>
    byIosPredicate(`type == "XCUIElementTypeTextField" AND placeholderValue == "${placeholder}"`)

export class CheckoutPaymentScreen extends BaseScreen {
    // TODO verify on iOS: placeholders taken from the storyboard, check them with Appium Inspector
    private get nameOnCard() { return $(onPlatform({ android: byAndroidId('nameET'), ios: iosFieldWithPlaceholder('Maxim Winter') })) }
    private get cardNumber() { return $(onPlatform({ android: byAndroidId('cardNumberET'), ios: iosFieldWithPlaceholder('3258 1265 7568 7896') })) }
    private get expiry() { return $(onPlatform({ android: byAndroidId('expirationDateET'), ios: iosFieldWithPlaceholder('03/25') })) }
    private get securityCode() { return $(onPlatform({ android: byAndroidId('securityCodeET'), ios: iosFieldWithPlaceholder('123') })) }
    private get reviewOrderButton() { return $(onPlatform({ android: byAndroidId('paymentBtn'), ios: byIosText('Review Order') })) }

    protected get screenReady() {
        return $(onPlatform({ android: byAndroidId('cardNumberET'), ios: byA11y('Payment-screen') }))
    }

    async fillAndContinue(card: PaymentCard): Promise<void> {
        await MobileActions.fillForm([
            [this.nameOnCard, card.name],
            [this.cardNumber, card.number],
            [this.expiry, card.expiry],
            [this.securityCode, card.securityCode],
        ])
        await MobileActions.scrollUntilVisible(this.reviewOrderButton)
        await MobileActions.tap(this.reviewOrderButton, 'Review Order')
    }
}

export const checkoutPaymentScreen = new CheckoutPaymentScreen()
