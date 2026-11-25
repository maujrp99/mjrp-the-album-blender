/**
 * F93 (NFR-03; F82, REQ-10): the words of a feature with a switch are not in the code's dictionaries, so the site's reader
 * does not know them when it reads what the owner published. A text published for one of them is refused as unknown UNTIL
 * the feature comes down and adds its English to the reserve; then what was read is checked again and the text is applied,
 * with the rest of the published layer as it was. With the feature off it is never applied.
 */
import { describe, it, expect, vi } from 'vitest'
import { createPublishedContentReader, textsCopyKey } from '../../../public/js/services/content/publishedContentReader.js'
import { en as featureEnglish } from '../../../public/js/features/discogs/texts.js'

const FEATURE_KEY = 'shell.footer.discogsNotice'
const SITE = { 'start.title': 'Create' }
const PUBLISHED = { 'start.title': 'Start here', [FEATURE_KEY]: 'We read Discogs for you.' }

function readerWith({ texts = PUBLISHED, rev = 7 } = {}) {
    const kept = new Map()
    const storage = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => { kept.set(key, value) }, removeItem: (key) => { kept.delete(key) } }
    const applied = []
    const reader = createPublishedContentReader({
        repository: { readTexts: async () => ({ exists: true, data: { _schemaVersion: 1, rev, texts } }), readSite: async () => ({ exists: false }) },
        storage, english: SITE, getLocale: () => 'en', onLocaleChange: () => () => { }, now: () => 1000,
        applyTexts: (locale, values) => applied.push([locale, { ...values }])
    })
    return { reader, applied, kept }
}

describe('a text published for a word of a feature with a switch', () => {
    it('the dictionary of the feature holds the word, and the code of the site does not', () => {
        expect(featureEnglish[FEATURE_KEY]).toMatch(/Discogs/)
        expect(SITE[FEATURE_KEY]).toBeUndefined()
    })

    it('with the feature off: refused as unknown, never applied; the rest of what was published is', async () => {
        const { reader, applied } = readerWith()
        await reader.start().done

        expect(applied.at(-1)).toEqual(['en', { 'start.title': 'Start here' }])
        expect(reader.state('en').rejected).toEqual([{ key: FEATURE_KEY, reason: 'unknown_key' }])
    })

    it('the feature comes down: its English joins the reserve, what was read is checked again, and the published text is applied', async () => {
        const { reader, applied, kept } = readerWith()
        await reader.start().done
        reader.extendReserve(featureEnglish)

        expect(applied.at(-1)).toEqual(['en', PUBLISHED])
        expect(reader.state('en')).toMatchObject({ source: 'published', reason: 'read', rev: 7, rejected: [] })
        // and the copy kept in the browser has it for the next opening
        expect(JSON.parse(kept.get(textsCopyKey('en'))).texts).toEqual(PUBLISHED)
    })

    it('the feature came down BEFORE the read ended: the text is applied when the read arrives', async () => {
        const { reader, applied } = readerWith()
        const started = reader.start()
        reader.extendReserve(featureEnglish)
        await started.done

        expect(applied.at(-1)).toEqual(['en', PUBLISHED])
    })

    it('a published text that breaks the rule of its word is still refused, alone (the placeholders of the English)', async () => {
        const key = Object.keys(featureEnglish).find(name => /\{\w+\}/.test(featureEnglish[name]))
        const { reader, applied } = readerWith({ texts: { 'start.title': 'Start here', [key]: 'no placeholder here' } })
        await reader.start().done
        reader.extendReserve(featureEnglish)

        expect(applied.at(-1)).toEqual(['en', { 'start.title': 'Start here' }])
        expect(reader.state('en').rejected.map(entry => entry.key)).toEqual([key])
    })

    it('nothing was published: adding the reserve applies nothing and changes no state', async () => {
        const kept = new Map()
        const applied = vi.fn()
        const reader = createPublishedContentReader({
            repository: { readTexts: async () => ({ exists: false }), readSite: async () => ({ exists: false }) },
            storage: { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => { kept.set(key, value) }, removeItem: (key) => { kept.delete(key) } },
            english: SITE, getLocale: () => 'en', onLocaleChange: () => () => { }, applyTexts: applied
        })
        await reader.start().done
        applied.mockClear()
        reader.extendReserve(featureEnglish)

        expect(applied).not.toHaveBeenCalled()
        expect(reader.state('en')).toMatchObject({ source: 'code', reason: 'not_found' })
    })
})
