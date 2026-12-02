import { BasePage } from './base.page.js'
import { byDataTest } from '../helpers/selectors.js'
import { WebActions } from '../helpers/web-actions.js'

export class CheckoutCompletePage extends BasePage {
    protected readonly path = '/checkout-complete.html'

    private get header() { return $(byDataTest('complete-header')) }
    private get backHomeButton() { return $(byDataTest('back-to-products')) }

    protected get pageReady() { return this.header }

    async headerText(): Promise<string> {
        return this.header.getText()
    }

    async backToProducts(): Promise<void> {
        await WebActions.click(this.backHomeButton, 'Back Home')
    }
}

export const checkoutCompletePage = new CheckoutCompletePage()
