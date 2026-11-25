/**
 * F100 (UAT-335): the entry page puts on itself the title of its tab, the icon and the mark the owner published from the
 * Painel (public/splash/publishedIdentity.js), read after the load by Firestore's REST address and checked by the one
 * validator; nothing published, a failed read or a document that does not pass leaves the page as its HTML has it.
 */
import { describe, it, expect, vi } from 'vitest'
import { IDENTITY_DOCUMENT, applyIdentity, identityOfAnswer, readPublishedIdentity, startPublishedIdentity } from '../../public/splash/publishedIdentity.js'
import { BATCH_GET_URL } from '../../public/splash/publishedCrate.js'
import { codeIdentity } from '../../shared/content/identity.js'

const PNG = 'data:image/png;base64,iVBORw=='
const text = (value) => ({ stringValue: value })
const titles = (pair) => ({ mapValue: { fields: { en: text(pair.en), pt: text(pair.pt) } } })
/** The REST answer of a published identity. */
const answerOf = (over = {}) => {
    const value = { ...codeIdentity(), ...over }
    return [{ found: { fields: {
        _schemaVersion: { integerValue: '1' }, rev: { integerValue: '3' },
        order: { arrayValue: { values: value.order.map(text) } },
        entryTitle: titles(value.entryTitle), panelTitle: titles(value.panelTitle), icon: text(value.icon), mark: text(value.mark)
    } } }]
}
const page = () => {
    document.head.innerHTML = '<title>The page\'s own</title><link rel="icon" type="image/png" href="/favicon.png">'
    document.body.innerHTML = '<a class="home"><img class="logo" alt="The Album Blender" src="/splash/wordmark.jpg"></a>'
    document.title = "The page's own"
    return document
}
const seen = (doc) => ({ title: doc.title, icon: doc.querySelector('link[rel="icon"]').getAttribute('href'), mark: doc.querySelector('img.logo').getAttribute('src') })

describe('the identity on the entry page', () => {
    it('reads the REST answer through the one validator; nothing published or a document that does not pass is null', () => {
        expect(identityOfAnswer(answerOf({ icon: PNG, entryTitle: { en: 'Blender', pt: '' } }))).toEqual({ ...codeIdentity(), icon: PNG, entryTitle: { en: 'Blender', pt: '' } })
        expect(identityOfAnswer([{ missing: IDENTITY_DOCUMENT }])).toBeNull()
        expect(identityOfAnswer(answerOf({ icon: 'https://evil.example/i.png' }))).toBeNull()
        expect(identityOfAnswer(answerOf({ order: ['home'] }))).toBeNull()
        expect(identityOfAnswer({ error: 'x' })).toBeNull()
    })

    it('puts the title in the language on screen, the icon and the mark on the page; what the owner left blank stays the page\'s own', () => {
        const doc = page()
        applyIdentity(doc, { ...codeIdentity(), entryTitle: { en: 'Whole albums', pt: '' }, icon: PNG }, 'pt')
        expect(seen(doc)).toEqual({ title: "The page's own", icon: PNG, mark: '/splash/wordmark.jpg' })
        applyIdentity(doc, { ...codeIdentity(), entryTitle: { en: 'Whole albums', pt: '' }, mark: PNG }, 'en')
        expect(seen(doc)).toEqual({ title: 'Whole albums', icon: PNG, mark: PNG })
        applyIdentity(page(), null, 'en')
        expect(seen(document)).toEqual({ title: "The page's own", icon: '/favicon.png', mark: '/splash/wordmark.jpg' })
    })

    it('asks Firestore\'s REST address for the one document, with no credential, and a failure is null, never an error', async () => {
        const fetch = vi.fn(async () => ({ ok: true, json: async () => answerOf({ mark: PNG }) }))
        const win = { fetch, setTimeout, clearTimeout, AbortController }
        expect((await readPublishedIdentity(win)).mark).toBe(PNG)
        expect(fetch).toHaveBeenCalledWith(BATCH_GET_URL, expect.objectContaining({ method: 'POST', credentials: 'omit', body: JSON.stringify({ documents: [IDENTITY_DOCUMENT] }) }))
        expect(await readPublishedIdentity({ ...win, fetch: async () => ({ ok: false }) })).toBeNull()
        expect(await readPublishedIdentity({ ...win, fetch: async () => { throw new Error('offline') } })).toBeNull()
        expect(await readPublishedIdentity({ setTimeout, clearTimeout })).toBeNull()
    })

    it('after the load, reads and puts it on the page, in the language the page is in', async () => {
        const doc = page()
        const win = { document: doc, fetch: async () => ({ ok: true, json: async () => answerOf({ entryTitle: { en: 'Whole albums', pt: 'Álbuns inteiros' }, icon: PNG }) }), setTimeout, clearTimeout, AbortController, addEventListener: () => {} }
        const identity = await startPublishedIdentity(win, () => 'pt')
        expect(identity.entryTitle.pt).toBe('Álbuns inteiros')
        expect(seen(doc)).toEqual({ title: 'Álbuns inteiros', icon: PNG, mark: '/splash/wordmark.jpg' })
    })
})
