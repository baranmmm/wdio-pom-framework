import { BaseScreen } from './base.screen.js'
import { byA11y, byAndroidId, byIosPredicate, byIosText, onPlatform } from '../helpers/selectors.js'
import type { ShippingAddress } from '../data/test-data.js'
import { MobileActions } from '../helpers/mobile-actions.js'

/** iOS text field found by its placeholder, because the address fields have no identifiers. */
const iosFieldWithPlaceholder = (placeholder: string) =>
    byIosPredicate(`type == "XCUIElementTypeTextField" AND placeholderValue == "${placeholder}"`)

export class CheckoutAddressScreen extends BaseScreen {
    private get fullName() { return $(onPlatform({ android: byAndroidId('fullNameET'), ios: iosFieldWithPlaceholder('Rebecca Winter') })) }
    private get address1() { return $(onPlatform({ android: byAndroidId('address1ET'), ios: iosFieldWithPlaceholder('Mandorley 112') })) }
    private get address2() { return $(onPlatform({ android: byAndroidId('address2ET'), ios: iosFieldWithPlaceholder('Entrance 1') })) }
    private get city() { return $(onPlatform({ android: byAndroidId('cityET'), ios: iosFieldWithPlaceholder('Truro') })) }
    private get state() { return $(onPlatform({ android: byAndroidId('stateET'), ios: iosFieldWithPlaceholder('Cornwall') })) }
    private get zip() { return $(onPlatform({ android: byAndroidId('zipET'), ios: iosFieldWithPlaceholder('89750') })) }
    private get country() { return $(onPlatform({ android: byAndroidId('countryET'), ios: iosFieldWithPlaceholder('United Kingdom') })) }
    private get toPaymentButton() { return $(onPlatform({ android: byAndroidId('paymentBtn'), ios: byIosText('To Payment') })) }

    protected get screenReady() {
        return $(onPlatform({ android: byAndroidId('fullNameET'), ios: byA11y('ShippingAddress-screen') }))
    }

    async fillAndContinue(address: ShippingAddress): Promise<void> {
        const fields: Array<[ReturnType<typeof $>, string]> = [
            [this.fullName, address.fullName],
            [this.address1, address.address1],
            [this.city, address.city],
            [this.zip, address.zip],
            [this.country, address.country],
        ]
        if (address.address2) {
            fields.splice(2, 0, [this.address2, address.address2])
        }
        if (address.state) {
            fields.splice(fields.length - 2, 0, [this.state, address.state])
        }
        await MobileActions.fillForm(fields)
        await MobileActions.scrollUntilVisible(this.toPaymentButton)
        await MobileActions.tap(this.toPaymentButton, 'To Payment')
    }
}

export const checkoutAddressScreen = new CheckoutAddressScreen()
