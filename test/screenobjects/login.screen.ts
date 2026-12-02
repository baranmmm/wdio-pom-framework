import { BaseScreen } from './base.screen.js'
import { byA11y, byAndroidId, byIosTypeIndex, onPlatform } from '../helpers/selectors.js'
import { MobileActions } from '../helpers/mobile-actions.js'

/** Login screen. The app shows it when checkout starts without a logged-in user. */
export class LoginScreen extends BaseScreen {
    private get usernameField() {
        // TODO verify on iOS: the field has no identifier, so it is found by position
        return $(onPlatform({ android: byAndroidId('nameET'), ios: byIosTypeIndex('TextField', 1) }))
    }

    private get passwordField() {
        return $(onPlatform({ android: byAndroidId('passwordET'), ios: byIosTypeIndex('SecureTextField', 1) }))
    }

    private get loginButton() {
        return $(onPlatform({ android: byAndroidId('loginBtn'), ios: byA11y('Login Button') }))
    }

    private get usernameError() { return $(byAndroidId('nameErrorTV')) }
    private get passwordError() { return $(byAndroidId('passwordErrorTV')) }

    protected get screenReady() { return this.loginButton }

    async login(username: string, password: string): Promise<void> {
        await MobileActions.type(this.usernameField, username, 'Username')
        await MobileActions.type(this.passwordField, password, 'Password', true)
        await MobileActions.tap(this.loginButton, 'Login')
    }

    /** Android: the error under the username field, for example "Username is required". */
    async usernameErrorText(): Promise<string> {
        await this.usernameError.waitForDisplayed()
        return this.usernameError.getText()
    }

    /** Android: the error under the password field, also used for the locked-out message. */
    async passwordErrorText(): Promise<string> {
        await this.passwordError.waitForDisplayed()
        return this.passwordError.getText()
    }
}

export const loginScreen = new LoginScreen()
