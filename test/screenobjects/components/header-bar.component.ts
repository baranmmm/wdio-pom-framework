import { byA11y, byAndroidId, onPlatform } from '../../helpers/selectors.js'
import { MobileActions } from '../../helpers/mobile-actions.js'

/**
 * Navigation shown on every screen. On Android it is the top bar (menu, cart icon with badge),
 * on iOS it is the bottom tab bar (Catalog, Cart, More). The test does not need to know which.
 */
export class HeaderBar {
    private get cartButton() {
        return $(onPlatform({ android: byAndroidId('cartIV'), ios: byA11y('Cart-tab-item') }))
    }

    private get catalogButton() {
        return $(onPlatform({ android: byAndroidId('menuIV'), ios: byA11y('Catalog-tab-item') }))
    }

    private get menuButton() {
        return $(onPlatform({ android: byAndroidId('menuIV'), ios: byA11y('More-tab-item') }))
    }

    /** Android only: the number on the cart icon. */
    private get cartBadge() { return $(byAndroidId('cartTV')) }

    async openCart(): Promise<void> {
        await MobileActions.tap(this.cartButton, 'the cart')
    }

    async openMenu(): Promise<void> {
        await MobileActions.tap(this.menuButton, 'the menu')
    }

    /** iOS only: back to the catalog tab. On Android the catalog is opened from the menu. */
    async openCatalog(): Promise<void> {
        await MobileActions.tap(this.catalogButton, 'Catalog')
    }

    /**
     * Number of items in the cart, read from the badge on Android and from the tab's value on iOS.
     * Returns 0 when there is no badge.
     */
    async cartCount(): Promise<number> {
        if (driver.isIOS) {
            // TODO verify on iOS: the Cart tab shows the count as its badge value
            const value = await this.cartButton.getAttribute('value')
            return value ? Number.parseInt(value, 10) || 0 : 0
        }
        return (await this.cartBadge.isDisplayed()) ? Number(await this.cartBadge.getText()) : 0
    }
}
