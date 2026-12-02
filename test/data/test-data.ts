import type { Pet } from '../api/pet.api.js'

/** Test data in one place, so a changed product name or price is fixed once, not in every spec. */

// ---------------------------------------------------------------------------------------------
// Web: Sauce Demo
// ---------------------------------------------------------------------------------------------

export const WebUsers = {
    standard: 'standard_user',
    lockedOut: 'locked_out_user',
    problem: 'problem_user',
    performanceGlitch: 'performance_glitch_user',
    error: 'error_user',
    visual: 'visual_user',
} as const

export const WebErrors = {
    lockedOut: 'Epic sadface: Sorry, this user has been locked out.',
    wrongCredentials: 'Epic sadface: Username and password do not match any user in this service',
    usernameRequired: 'Epic sadface: Username is required',
    passwordRequired: 'Epic sadface: Password is required',
} as const

export const WebProducts = {
    backpack: { name: 'Sauce Labs Backpack', price: 29.99 },
    bikeLight: { name: 'Sauce Labs Bike Light', price: 9.99 },
    boltTShirt: { name: 'Sauce Labs Bolt T-Shirt', price: 15.99 },
    fleeceJacket: { name: 'Sauce Labs Fleece Jacket', price: 49.99 },
    onesie: { name: 'Sauce Labs Onesie', price: 7.99 },
} as const

/** Sauce Demo adds 8% tax to the item total. */
export const WEB_TAX_RATE = 0.08

// ---------------------------------------------------------------------------------------------
// Mobile: Sauce Labs My Demo App
// ---------------------------------------------------------------------------------------------

export const MobileUsers = {
    standard: { username: 'bod@example.com', password: '10203040' },
    lockedOut: { username: 'alice@example.com', password: '10203040' },
} as const

export const MobileErrors = {
    lockedOut: 'Sorry this user has been locked out.',
} as const

/**
 * App bug (My Demo App 2.2.0 and 2.3.0): the catalog shows colour variants, but tapping any card after the
 * sixth crashes the app (ArrayIndexOutOfBoundsException in ProductCatalogFragment). The first six cards are
 * the backpack variants, so the specs use those until the app is fixed. "Backpack (green)" crashes too
 * (NullPointerException), so it is left out.
 */
export const MobileProducts = {
    backpack: { name: 'Sauce Labs Backpack', price: 29.99 },
    backpackRed: { name: 'Sauce Labs Backpack (red)', price: 29.99 },
    backpackOrange: { name: 'Sauce Labs Backpack (orange)', price: 29.99 },
    // Crash the app when tapped in the catalog, see above
    bikeLight: { name: 'Sauce Labs Bike Light', price: 9.99 },
    boltTShirt: { name: 'Sauce Labs Bolt T-Shirt', price: 15.99 },
    fleeceJacket: { name: 'Sauce Labs Fleece Jacket', price: 49.99 },
    onesie: { name: 'Sauce Labs Onesie', price: 7.99 },
} as const

export interface ShippingAddress {
    fullName: string
    address1: string
    address2?: string
    city: string
    state?: string
    zip: string
    country: string
}

export interface PaymentCard {
    name: string
    number: string
    expiry: string
    securityCode: string
}

/** A fake address and card. The demo app accepts any values in the right format. */
export const aShippingAddress = (overrides: Partial<ShippingAddress> = {}): ShippingAddress => ({
    fullName: 'Rebecca Winter',
    address1: 'Mandorley 112',
    address2: 'Entrance 1',
    city: 'Truro',
    state: 'Cornwall',
    zip: '89750',
    country: 'United Kingdom',
    ...overrides,
})

export const aPaymentCard = (overrides: Partial<PaymentCard> = {}): PaymentCard => ({
    name: 'Rebecca Winter',
    number: '3258125675687891',
    expiry: '0329',
    securityCode: '123',
    ...overrides,
})

// ---------------------------------------------------------------------------------------------
// API: Swagger Petstore
// ---------------------------------------------------------------------------------------------

/** A unique id per call, so parallel runs on the shared Petstore never use the same pet. */
export const uniqueId = (): number => Date.now() * 1000 + Math.floor(Math.random() * 1000)

/** Builds a valid pet; pass only the fields a test cares about. */
export const aPet = (overrides: Partial<Pet> = {}): Pet => {
    const id = uniqueId()
    return {
        id,
        name: `wdio-pet-${id}`,
        photoUrls: ['https://example.com/photo.png'],
        category: { id: 1, name: 'Dogs' },
        tags: [{ id: 1, name: 'automation' }],
        status: 'available',
        ...overrides,
    }
}
