import { BasePage } from './base.page.js'
import { byDataTest, toSlug } from '../helpers/selectors.js'
import { WebActions } from '../helpers/web-actions.js'
import { HeaderComponent } from './components/header.component.js'

export class CartPage extends BasePage {
    protected readonly path = '/cart.html'
    readonly header = new HeaderComponent()

    private get checkoutButton() { return $(byDataTest('checkout')) }
    private get continueShoppingButton() { return $(byDataTest('continue-shopping')) }
    private removeButton(productName: string) { return $(byDataTest(`remove-${toSlug(productName)}`)) }

    protected get pageReady() { return this.checkoutButton }

    async itemNames(): Promise<string[]> {
        return WebActions.getTexts(byDataTest('inventory-item-name'))
    }

    async itemPrices(): Promise<number[]> {
        return (await WebActions.getTexts(byDataTest('inventory-item-price'))).map(WebActions.parsePrice)
    }

    async remove(productName: string): Promise<void> {
        await WebActions.click(this.removeButton(productName), `Remove for ${productName}`)
    }

    async checkout(): Promise<void> {
        await WebActions.click(this.checkoutButton, 'Checkout')
    }

    async continueShopping(): Promise<void> {
        await WebActions.click(this.continueShoppingButton, 'Continue Shopping')
    }
}

export const cartPage = new CartPage()
