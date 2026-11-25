/**
 * F100 (UAT-335): the identity of the app as the app reads it (services/content/publishedIdentity.js): what is published and
 * passes the check; the code's when nothing is published, the read fails or is late, or what is there does not pass; the order
 * and the titles of the last read kept in the browser (never the images).
 */
import { describe, it, expect, vi } from 'vitest'
import { IDENTITY_COPY_KEY, createIdentityReader } from '../../../public/js/services/content/publishedIdentity.js'
import { codeIdentity } from '../../../shared/content/identity.js'

const PNG = 'data:image/png;base64,iVBORw0KGgo='
const ORDER = ['inventory', 'home', 'albums', 'blend', 'playlists']
const published = (over = {}) => ({ exists: true, data: { _schemaVersion: 1, rev: 2, ...codeIdentity(), ...over } })
const memory = (start = {}) => { const kept = { ...start }; return { kept, getItem: (key) => kept[key] ?? null, setItem: (key, text) => { kept[key] = text } } }

describe('the identity the app reads', () => {
    it('starts as the code\'s and becomes what is published, telling who listens', async () => {
        const reader = createIdentityReader({ read: async () => published({ order: ORDER, icon: PNG }) })
        const heard = vi.fn()
        reader.subscribe(heard)
        expect(reader.get()).toEqual(codeIdentity())
        await reader.open()
        expect(reader.get()).toEqual({ ...codeIdentity(), order: ORDER, icon: PNG })
        expect(heard).toHaveBeenCalledTimes(1)
    })

    it('keeps the code\'s when nothing is published, when the read fails and when what is there does not pass the check', async () => {
        for (const read of [async () => ({ exists: false }), async () => { throw new Error('offline') }, async () => published({ order: ['home'] }), async () => published({ icon: 'https://evil.example/i.png' })]) {
            const reader = createIdentityReader({ read })
            await reader.open()
            expect(reader.get()).toEqual(codeIdentity())
        }
    })

    it('a read that takes more than the deadline leaves what the app has', async () => {
        const reader = createIdentityReader({ read: () => new Promise(() => {}), deadlineMs: 5 })
        await reader.open()
        expect(reader.get()).toEqual(codeIdentity())
    })

    it('keeps the order and the titles of the last read in the browser, never the images, and starts from that copy', async () => {
        const storage = memory()
        const first = createIdentityReader({ read: async () => published({ order: ORDER, icon: PNG, mark: PNG }), storage })
        await first.open()
        expect(JSON.parse(storage.kept[IDENTITY_COPY_KEY])).toEqual({ order: ORDER, entryTitle: { en: '', pt: '' }, panelTitle: { en: '', pt: '' } })
        const next = createIdentityReader({ read: () => new Promise(() => {}), storage, deadlineMs: 5 })
        expect(next.get()).toEqual({ ...codeIdentity(), order: ORDER })
        // a copy somebody tampered with is not believed
        expect(createIdentityReader({ read: async () => ({ exists: false }), storage: memory({ [IDENTITY_COPY_KEY]: '{"order":["admin"]}' }) }).get()).toEqual(codeIdentity())
    })

    it('the Painel says what it saved, and only what passes the check is taken', () => {
        const reader = createIdentityReader({ read: async () => ({ exists: false }) })
        reader.set({ ...codeIdentity(), order: ORDER })
        expect(reader.get().order).toEqual(ORDER)
        reader.set({ ...codeIdentity(), order: ['home'] })
        expect(reader.get().order).toEqual(ORDER)
    })
})
