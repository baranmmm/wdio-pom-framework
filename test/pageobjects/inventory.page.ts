import { BasePage } from './base.page.js'
import { byDataTest, toSlug } from '../helpers/selectors.js'
import { WebActions } from '../helpers/web-actions.js'
import { HeaderComponent } from './components/header.component.js'

export type SortOption = 'az' | 'za' | 'lohi' | 'hilo'

/** The product list shown after login. */
export class InventoryPage extends BasePage {
    protected readonly path = '/inventory.html'
    readonly header = new HeaderComponent()

    private get pageTitle() { return $(byDataTest('title')) }
    private get sortDropdown() { return $(byDataTest('product-sort-container')) }
    private get items() { return $$(byDataTest('inventory-item')) }

    protected get pageReady() { return $(byDataTest('inventory-list')) }

    private addButton(productName: string) { return $(byDataTest(`add-to-cart-${toSlug(productName)}`)) }
    private removeButton(productName: string) { return $(byDataTest(`remove-${toSlug(productName)}`)) }
    private productLink(productName: string) { return $(`${byDataTest('inventory-item-name')}=${productName}`) }

    async heading(): Promise<string> {
        return this.pageTitle.getText()
    }

    async itemCount(): Promise<number> {
        return this.items.length
    }

    async addToCart(...productNames: string[]): Promise<void> {
        for (const name of productNames) {
            await WebActions.click(this.addButton(name), `Add to cart for ${name}`)
        }
    }

    async removeFromCart(productName: string): Promise<void> {
        await WebActions.click(this.removeButton(productName), `Remove for ${productName}`)
    }

    async isInCart(productName: string): Promise<boolean> {
        return this.removeButton(productName).isDisplayed()
    }

    async sortBy(option: SortOption): Promise<void> {
        await WebActions.selectByValue(this.sortDropdown, option)
    }

    async productNames(): Promise<string[]> {
        return WebActions.getTexts(byDataTest('inventory-item-name'))
    }

    async productPrices(): Promise<number[]> {
        return (await WebActions.getTexts(byDataTest('inventory-item-price'))).map(WebActions.parsePrice)
    }

    async openProduct(productName: string): Promise<void> {
        await WebActions.click(this.productLink(productName), productName)
    }
}

export const inventoryPage = new InventoryPage()
