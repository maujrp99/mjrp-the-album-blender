// @vitest-environment node
/**
 * F100 (UAT-335): the identity of the app the owner publishes (shared/content/identity.js): the order of the menu, the titles
 * of the tabs, the icon and the mark. One validator for the Painel, the repository, the app and the entry page.
 */
import { describe, it, expect } from 'vitest'
import { ICON_MAX, MARK_MAX, STOPS, buildIdentitySave, changedFields, codeIdentity, readIdentityDocument, sameIdentity, validateIdentity } from '../../../shared/content/identity.js'

const PNG = 'data:image/png;base64,iVBORw0KGgo='
const reason = (over) => { const checked = validateIdentity({ ...codeIdentity(), ...over }); return checked.ok ? 'ok' : checked.reason }

describe('the identity of the app', () => {
    it('the identity of the code passes: the order of the code, no title and no image', () => {
        expect(validateIdentity(codeIdentity())).toEqual({ ok: true, value: codeIdentity() })
        expect(codeIdentity().order).toEqual([...STOPS])
    })

    it('the order is every stop, once', () => {
        expect(reason({ order: ['inventory', 'playlists', 'blend', 'albums', 'home'] })).toBe('ok')
        for (const order of [['home'], ['home', 'home', 'blend', 'playlists', 'inventory'], [...STOPS, 'home'], ['home', 'albums', 'blend', 'playlists', 'admin'], 'home', null]) expect(reason({ order })).toBe('order')
    })

    it('a title is one line of at most 120 characters, in the two languages; it is kept without the spaces around it', () => {
        expect(reason({ entryTitle: { en: 'x'.repeat(121), pt: '' } })).toBe('entryTitle')
        expect(reason({ panelTitle: { en: 'a\nb', pt: '' } })).toBe('panelTitle')
        expect(reason({ panelTitle: { en: '' } })).toBe('panelTitle')
        expect(reason({ entryTitle: { en: '', pt: '', es: '' } })).toBe('entryTitle')
        const checked = validateIdentity({ ...codeIdentity(), entryTitle: { en: ' The Album Blender ', pt: '' } })
        expect(checked.ok && checked.value.entryTitle.en).toBe('The Album Blender')
    })

    it('an image is nothing or a data: address of the closed list of types, inside its size', () => {
        expect(reason({ icon: PNG, mark: 'data:image/webp;base64,AAAA' })).toBe('ok')
        for (const icon of ['https://evil.example/i.png', 'data:image/svg+xml;base64,AAAA', 'data:image/jpeg;base64,AAAA', 'data:image/png;base64,AA AA', `data:image/png;base64,${'A'.repeat(ICON_MAX)}`, 7]) expect(reason({ icon })).toBe('icon')
        for (const mark of ['javascript:alert(1)', 'data:text/html;base64,AAAA', `data:image/jpeg;base64,${'A'.repeat(MARK_MAX)}`]) expect(reason({ mark })).toBe('mark')
    })

    it('reads the stored document, and refuses another version of the shape or a field that does not pass', () => {
        expect(readIdentityDocument({ _schemaVersion: 1, rev: 4, ...codeIdentity(), icon: PNG })).toEqual({ ok: true, rev: 4, value: { ...codeIdentity(), icon: PNG } })
        expect(readIdentityDocument({ _schemaVersion: 2, rev: 4, ...codeIdentity() })).toEqual({ ok: false, reason: 'schema_version' })
        expect(readIdentityDocument({ _schemaVersion: 1, rev: 4, ...codeIdentity(), order: [] })).toEqual({ ok: false, reason: 'order' })
        expect(readIdentityDocument(null)).toEqual({ ok: false, reason: 'not_a_document' })
    })

    it('a save carries the next rev and says which fields changed', () => {
        const moved = { ...codeIdentity(), order: ['albums', 'home', 'blend', 'playlists', 'inventory'] }
        expect(buildIdentitySave(null, moved)).toEqual({ data: { _schemaVersion: 1, rev: 1, ...moved }, changed: ['order'] })
        const next = buildIdentitySave({ _schemaVersion: 1, rev: 1, ...moved }, { ...moved, mark: PNG })
        expect(next.data.rev).toBe(2)
        expect(next.changed).toEqual(['mark'])
        expect(sameIdentity(moved, { ...moved })).toBe(true)
        expect(changedFields(codeIdentity(), { ...moved, icon: PNG })).toEqual(['order', 'icon'])
    })
})
