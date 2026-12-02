import { BaseScreen } from './base.screen.js'
import { byA11y, byAndroidId, onPlatform } from '../helpers/selectors.js'
import { MobileActions } from '../helpers/mobile-actions.js'
import { WebActions } from '../helpers/web-actions.js'
import { HeaderBar } from './components/header-bar.component.js'

export class ProductDetailScreen extends BaseScreen {
    readonly header = new HeaderBar()

    private get addToCartButton() {
        return $(onPlatform({ android: byAndroidId('cartBt'), ios: byA11y('Add To Cart') }))
    }

    private get plusButton() {
        return $(onPlatform({ android: byAndroidId('plusIV'), ios: byA11y('AddPlus Icons') }))
    }

    private get minusButton() {
        return $(onPlatform({ android: byAndroidId('minusIV'), ios: byA11y('SubtractMinus Icons') }))
    }

    private get quantityLabel() {
        return $(onPlatform({ android: byAndroidId('noTV'), ios: byA11y('Amount') }))
    }

    private get priceLabel() {
        return $(onPlatform({ android: byAndroidId('priceTV'), ios: byA11y('Price') }))
    }

    protected get screenReady() {
        return $(onPlatform({ android: byAndroidId('cartBt'), ios: byA11y('ProductDetails-screen') }))
    }

    async price(): Promise<number> {
        return WebActions.parsePrice(await this.priceLabel.getText())
    }

    async quantity(): Promise<number> {
        return Number(await this.quantityLabel.getText())
    }

    /** Sets the quantity with the + and - buttons, starting from the current value. */
    async setQuantity(target: number): Promise<void> {
        let current = await this.quantity()
        while (current < target) {
            await MobileActions.tap(this.plusButton, '+')
            current++
        }
        while (current > target) {
            await MobileActions.tap(this.minusButton, '-')
            current--
        }
    }

    async addToCart(): Promise<void> {
        await MobileActions.scrollUntilVisible(this.addToCartButton)
        await MobileActions.tap(this.addToCartButton, 'Add to cart')
    }
}

export const productDetailScreen = new ProductDetailScreen()
