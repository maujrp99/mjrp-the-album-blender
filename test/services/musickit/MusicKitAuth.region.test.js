/**
 * F136: every catalog call uses the store of the person's Apple Music ACCOUNT once they authorized (on this visit or an earlier one), so
 * what is searched and what is exported come from the same store. Before that, the browser's language says the region.
 */
import { describe, it, expect, vi, afterEach } from 'vitest'
import { MusicKitAuth } from '../../../public/js/services/musickit/MusicKitAuth.js'

const withLanguage = (language) => vi.spyOn(navigator, 'language', 'get').mockReturnValue(language)

describe('the region of the catalog (F136)', () => {
    afterEach(() => { vi.restoreAllMocks() })

    it('before any authorization: the browser\'s region, not MusicKit\'s «us» default', () => {
        withLanguage('pt-BR')
        const auth = new MusicKitAuth()
        auth.music = { isAuthorized: false, storefrontId: 'us' }
        expect(auth.getStorefront()).toBe('br')
        expect(auth.getAccountStorefront()).toBeNull()
    })

    it('authorized: the store of the account, even with a browser in English', () => {
        withLanguage('en-US')
        const auth = new MusicKitAuth()
        auth._storefront = 'us' // what the start wrote from the browser
        auth.music = { isAuthorized: true, storefrontId: 'br' }
        expect(auth.getStorefront()).toBe('br')
    })

    it('authorized on an earlier visit (MusicKit says so once started): the store of the account', () => {
        withLanguage('en-US')
        const auth = new MusicKitAuth()
        auth.music = { isAuthorized: true, storefrontId: 'BR' }
        expect(auth.isAuthorized).toBe(false)
        expect(auth.getStorefront()).toBe('br')
    })
})
