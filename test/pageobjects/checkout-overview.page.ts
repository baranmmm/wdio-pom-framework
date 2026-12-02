import { BasePage } from './base.page.js'
import { byDataTest } from '../helpers/selectors.js'
import { WebActions } from '../helpers/web-actions.js'

export interface OrderTotals {
    itemTotal: number
    tax: number
    total: number
}

/** Checkout step two: order summary with item total, tax and total. */
export class CheckoutOverviewPage extends BasePage {
    protected readonly path = '/checkout-step-two.html'

    private get subtotalLabel() { return $(byDataTest('subtotal-label')) }
    private get taxLabel() { return $(byDataTest('tax-label')) }
    private get totalLabel() { return $(byDataTest('total-label')) }
    private get finishButton() { return $(byDataTest('finish')) }

    protected get pageReady() { return this.finishButton }

    async itemPrices(): Promise<number[]> {
        return (await WebActions.getTexts(byDataTest('inventory-item-price'))).map(WebActions.parsePrice)
    }

    async totals(): Promise<OrderTotals> {
        return {
            itemTotal: WebActions.parsePrice(await this.subtotalLabel.getText()),
            tax: WebActions.parsePrice(await this.taxLabel.getText()),
            total: WebActions.parsePrice(await this.totalLabel.getText()),
        }
    }

    async finish(): Promise<void> {
        await WebActions.click(this.finishButton, 'Finish')
    }
}

export const checkoutOverviewPage = new CheckoutOverviewPage()
