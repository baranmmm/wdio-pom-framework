import { BaseScreen } from './base.screen.js'
import { byA11y, byAndroidId, byAndroidIdAndText, byIosPredicate, onPlatform } from '../helpers/selectors.js'
import { MobileActions } from '../helpers/mobile-actions.js'
import { ANDROID_PACKAGE } from '../helpers/configuration.js'
import { HeaderBar } from './components/header-bar.component.js'

/** The product list, the first screen after the app starts. */
export class CatalogScreen extends BaseScreen {
    readonly header = new HeaderBar()

    protected get screenReady() {
        return $(onPlatform({ android: byAndroidId('productRV'), ios: byA11y('Catalog-screen') }))
    }

    private productTitle(name: string) {
        return $(onPlatform({
            android: byAndroidIdAndText('titleTV', name),
            ios: byIosPredicate(`name == "Product Name" AND label == "${name}"`),
        }))
    }

    /**
     * The tappable part of a product card. On Android only the image opens the detail screen (the title
     * does not react), so the image next to the title is used. XPath is the only way to reach a sibling.
     */
    private productLink(name: string) {
        return $(onPlatform({
            android: `//*[@resource-id="${ANDROID_PACKAGE}:id/titleTV" and @text="${name}"]`
                + `/preceding-sibling::*[@resource-id="${ANDROID_PACKAGE}:id/productIV"]`,
            ios: byIosPredicate(`name == "Product Name" AND label == "${name}"`),
        }))
    }

    private get productTitles() {
        return onPlatform({
            android: byAndroidId('titleTV'),
            ios: byIosPredicate('name == "Product Name"'),
        })
    }

    /** Scrolls to the product if needed and opens its detail screen. */
    async openProduct(name: string): Promise<void> {
        await MobileActions.scrollUntilVisible(this.productTitle(name))
        // The image sits above the title; if the title is at the top edge, bring the image back into view
        await MobileActions.scrollUntilVisible(this.productLink(name), 'up', 2)
        await MobileActions.tap(this.productLink(name), name)
    }

    /** Titles of the products currently on screen. */
    async visibleProductNames(): Promise<string[]> {
        return MobileActions.getTexts(this.productTitles)
    }
}

export const catalogScreen = new CatalogScreen()
