import { BasePage } from './base.page.js'
import { Configuration } from '../helpers/configuration.js'
import { byDataTest } from '../helpers/selectors.js'
import { WebActions } from '../helpers/web-actions.js'

export class LoginPage extends BasePage {
    protected readonly path = '/'

    private get usernameInput() { return $(byDataTest('username')) }
    private get passwordInput() { return $(byDataTest('password')) }
    private get loginButton() { return $(byDataTest('login-button')) }
    private get errorMessage() { return $(byDataTest('error')) }

    protected get pageReady() { return this.loginButton }

    /** Fills the form and submits. Does not wait for the next page: the result can be success or an error. */
    async login(username: string, password = Configuration.webPassword()): Promise<void> {
        await WebActions.type(this.usernameInput, username, 'Username')
        await WebActions.type(this.passwordInput, password, 'Password', true)
        await WebActions.click(this.loginButton, 'Login')
    }

    async errorText(): Promise<string> {
        await this.errorMessage.waitForDisplayed()
        return this.errorMessage.getText()
    }

    async isErrorShown(): Promise<boolean> {
        return this.errorMessage.isDisplayed()
    }
}

export const loginPage = new LoginPage()
