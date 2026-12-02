import { byDataTest } from '../../helpers/selectors.js'
import { WebActions } from '../../helpers/web-actions.js'

/**
 * The header shown on every page after login: cart link, cart badge and burger menu.
 * A component, not a page: pages that show it expose it as `header`, so its locators live in one place.
 */
export class HeaderComponent {
    private get cartLink() { return $(byDataTest('shopping-cart-link')) }
    private get cartBadge() { return $(byDataTest('shopping-cart-badge')) }
    private get menuButton() { return $('#react-burger-menu-btn') }
    private get logoutLink() { return $(byDataTest('logout-sidebar-link')) }
    private get resetAppLink() { return $(byDataTest('reset-sidebar-link')) }
    private get closeMenuButton() { return $('#react-burger-cross-btn') }

    /** Number on the cart icon; 0 when the badge is not shown. */
    async cartCount(): Promise<number> {
        return (await this.cartBadge.isExisting()) ? Number(await this.cartBadge.getText()) : 0
    }

    async openCart(): Promise<void> {
        await WebActions.click(this.cartLink, 'the cart icon')
    }

    async logout(): Promise<void> {
        await this.openMenu()
        await WebActions.click(this.logoutLink, 'Logout')
    }

    /** Empties the cart through the app's own reset option. Faster than removing items one by one. */
    async resetAppState(): Promise<void> {
        await this.openMenu()
        await WebActions.click(this.resetAppLink, 'Reset App State')
        await WebActions.click(this.closeMenuButton, 'close menu')
    }

    private async openMenu(): Promise<void> {
        await WebActions.click(this.menuButton, 'the menu button')
    }
}
