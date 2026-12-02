import { BasePage } from './base.page.js'
import { byDataTest } from '../helpers/selectors.js'
import { WebActions } from '../helpers/web-actions.js'

export interface CustomerInfo {
    firstName: string
    lastName: string
    postalCode: string
}

/** Checkout step one: the customer's name and postal code. */
export class CheckoutInfoPage extends BasePage {
    protected readonly path = '/checkout-step-one.html'

    private get firstName() { return $(byDataTest('firstName')) }
    private get lastName() { return $(byDataTest('lastName')) }
    private get postalCode() { return $(byDataTest('postalCode')) }
    private get continueButton() { return $(byDataTest('continue')) }
    private get errorMessage() { return $(byDataTest('error')) }

    protected get pageReady() { return this.continueButton }

    async fillAndContinue(info: CustomerInfo): Promise<void> {
        await WebActions.fillForm([
            [this.firstName, info.firstName],
            [this.lastName, info.lastName],
            [this.postalCode, info.postalCode],
        ])
        await WebActions.click(this.continueButton, 'Continue')
    }

    async errorText(): Promise<string> {
        await this.errorMessage.waitForDisplayed()
        return this.errorMessage.getText()
    }
}

export const checkoutInfoPage = new CheckoutInfoPage()
