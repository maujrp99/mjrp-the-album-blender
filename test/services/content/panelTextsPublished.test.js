/**
 * F101 (REQ-02): the Painel's own words (`admin.*`) are edited in «Textos» and saved in the same published documents as the
 * site's. The site's reader does not know them: for a visitor a text published for one of them is refused as unknown and
 * never applied (he never downloads the Painel). When the Painel comes down it adds its English to the reserve (adminPanel.ts,
 * `extendPublishedReserve(adminEn)`, the door F93 opened for the features), what was read is checked again, and the Painel
 * speaks what the owner published.
 */
import { describe, it, expect } from 'vitest'
import { createPublishedContentReader } from '../../../public/js/services/content/publishedContentReader.js'
import { admin as panelEnglish } from '../../../public/js/i18n/en/admin.js'

const OWN_KEY = 'admin.bar.save'
const SITE = { 'start.title': 'Create' }
const PUBLISHED = { 'start.title': 'Start here', [OWN_KEY]: 'Save now' }

function readerWith(texts = PUBLISHED) {
    const kept = new Map()
    const storage = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => { kept.set(key, value) }, removeItem: (key) => { kept.delete(key) } }
    const applied = []
    const reader = createPublishedContentReader({
        repository: { readTexts: async () => ({ exists: true, data: { _schemaVersion: 1, rev: 4, texts } }), readSite: async () => ({ exists: false }) },
        storage, english: SITE, getLocale: () => 'en', onLocaleChange: () => () => { }, now: () => 1000,
        applyTexts: (locale, values) => applied.push([locale, { ...values }])
    })
    return { reader, applied }
}

describe('a text published for a word of the Painel itself', () => {
    it('for a visitor: refused as unknown, never applied; the texts of the site are', async () => {
        const { reader, applied } = readerWith()
        await reader.start().done
        expect(applied.at(-1)).toEqual(['en', { 'start.title': 'Start here' }])
        expect(reader.state('en').rejected).toEqual([{ key: OWN_KEY, reason: 'unknown_key' }])
    })

    it('with the Painel open: its English joins the reserve, and the Painel speaks what was published, with nothing refused', async () => {
        const { reader, applied } = readerWith()
        await reader.start().done
        reader.extendReserve(panelEnglish)
        expect(applied.at(-1)).toEqual(['en', PUBLISHED])
        expect(reader.state('en')).toMatchObject({ source: 'published', rejected: [] })
    })

    it('a published text that drops the {count} of its English is still refused, alone', async () => {
        const key = Object.keys(panelEnglish).find((name) => /\{count\}/.test(panelEnglish[name]))
        const { reader, applied } = readerWith({ ...PUBLISHED, [key]: 'no number here' })
        await reader.start().done
        reader.extendReserve(panelEnglish)
        expect(applied.at(-1)).toEqual(['en', PUBLISHED])
        expect(reader.state('en').rejected.map((entry) => entry.key)).toEqual([key])
    })
})
