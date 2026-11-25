/**
 * F99 (REQ-03, REQ-04; ADR-0025): the document of the owner's ranking sources (`published/sources`) and its one reader. The
 * frame is checked whole; each source is read by itself, and one this reader refuses is left out ALONE, named, with why.
 */
import { describe, it, expect } from 'vitest'
import {
    SOURCES_LIMITS, readSourcesDocument, buildSourceSave, nextSourceId,
    SOURCE_REFUSED_SHAPE, SOURCE_REFUSED_NAME, SOURCE_REFUSED_VERSION, SOURCE_REFUSED_DEFINITION
} from '../../../shared/content/rankingSources.js'
import { BALANCED_AS_SOURCE } from '../../../shared/content/rankingSource.js'
import { ownSourceRef, ownSourceIdOf, validateRecipeDefinition } from '../../../shared/content/recipeDefinition.js'

const byDuration = { lang: 1, kind: 'order', keys: [{ signals: ['duration'], direction: 'desc' }] }
const source = (over = {}) => ({ name: { pt: 'As mais longas', en: 'The longest' }, version: 1, definition: byDuration, ...over })
const doc = (sources = { 'source-1': source() }, over = {}) => ({ _schemaVersion: 1, rev: 4, sources, ...over })

describe('reading the published sources', () => {
    it('a document in shape is read: each source with its id, its name, its version and its definition with every default written', () => {
        const read = readSourcesDocument(doc())
        expect(read).toMatchObject({ ok: true, rev: 4, rejected: [] })
        expect(read.sources['source-1']).toEqual({
            id: 'source-1', name: { pt: 'As mais longas', en: 'The longest' }, version: 1,
            definition: { lang: 1, kind: 'order', keys: [{ signals: ['duration'], direction: 'desc', missing: 'last' }] }
        })
        expect(Object.isFrozen(read.sources['source-1'])).toBe(true)
    })

    it('a name in one language only is a name: the other comes empty', () => {
        expect(readSourcesDocument(doc({ 'source-1': source({ name: { pt: 'Só em português' } }) })).sources['source-1'].name).toEqual({ pt: 'Só em português', en: '' })
    })

    it('a source of a LATER version of the language is refused ALONE, said apart (`unknown_version`), and the others are read', () => {
        const read = readSourcesDocument(doc({ 'source-1': source(), 'source-2': source({ definition: { lang: 2, kind: 'order', keys: [] } }) }))
        expect(read.ok).toBe(true)
        expect(Object.keys(read.sources)).toEqual(['source-1'])
        expect(read.rejected).toHaveLength(1)
        expect(read.rejected[0]).toMatchObject({ id: 'source-2', reason: SOURCE_REFUSED_VERSION })
        expect(read.rejected[0].errors[0].message).toMatch(/reload/)
    })

    it('a source out of the language, out of shape, or with a bad name is refused alone, each with its reason', () => {
        const read = readSourcesDocument(doc({
            'source-1': source({ definition: { lang: 1, kind: 'order', keys: [{ signals: ['applePlays'], direction: 'desc' }] } }),
            'source-2': source({ code: 'return 1' }),
            'source-3': source({ version: 0 }),
            'source-4': source({ name: { pt: '', en: ' ' } }),
            'source-5': source({ name: { pt: 'x'.repeat(SOURCES_LIMITS.name + 1) } }),
            'source-6': source({ name: { pt: 'a‮b' } }),
            'source-7': source({ name: { es: 'Las largas' } }),
            'source-8': source()
        }))
        expect(read.rejected.map(entry => [entry.id, entry.reason])).toEqual([
            ['source-1', SOURCE_REFUSED_DEFINITION], ['source-2', SOURCE_REFUSED_SHAPE], ['source-3', SOURCE_REFUSED_SHAPE],
            ['source-4', SOURCE_REFUSED_NAME], ['source-5', SOURCE_REFUSED_NAME], ['source-6', SOURCE_REFUSED_NAME], ['source-7', SOURCE_REFUSED_NAME]
        ])
        expect(Object.keys(read.sources)).toEqual(['source-8'])
    })

    it('the frame is checked whole: not a map, no sources, an id out of form, more than 20', () => {
        expect(readSourcesDocument(null)).toEqual({ ok: false, reason: 'not_sources' })
        expect(readSourcesDocument({ rev: 1 })).toEqual({ ok: false, reason: 'not_sources' })
        expect(readSourcesDocument(doc({ 'Source 1': source() }))).toEqual({ ok: false, reason: 'id', id: 'Source 1' })
        const many = Object.fromEntries(Array.from({ length: 21 }, (_, i) => [`source-${i + 1}`, source()]))
        expect(readSourcesDocument(doc(many))).toEqual({ ok: false, reason: 'count' })
    })

    it('a document with no source yet is read as none', () => {
        expect(readSourcesDocument(doc({}))).toMatchObject({ ok: true, sources: {}, rejected: [] })
    })
})

describe('saving one source', () => {
    it('the first save makes the document: rev 1, the source as `source-1`, version 1', () => {
        const built = buildSourceSave(null, { name: { pt: 'A minha equilibrada', en: 'My balanced' }, definition: BALANCED_AS_SOURCE })
        expect(built).toMatchObject({ id: 'source-1', version: 1 })
        expect(built.data).toMatchObject({ _schemaVersion: 1, rev: 1 })
        expect(readSourcesDocument(built.data).sources['source-1'].definition).toEqual(JSON.parse(JSON.stringify(BALANCED_AS_SOURCE)))
    })

    it('a new source takes an id never used; saving a source again raises its version; the others stay as stored', () => {
        const live = doc({ 'source-1': source(), 'source-3': source({ version: 5 }) })
        const added = buildSourceSave(live, { name: { pt: 'Nova' }, definition: byDuration })
        expect(added).toMatchObject({ id: 'source-4', version: 1 })
        expect(added.data.rev).toBe(5)
        expect(added.data.sources['source-1']).toBe(live.sources['source-1'])
        const again = buildSourceSave(live, { id: 'source-3', name: { pt: 'De novo' }, definition: byDuration })
        expect(again).toMatchObject({ id: 'source-3', version: 6 })
        expect(Object.keys(again.data.sources)).toEqual(['source-1', 'source-3'])
    })

    it('a stored source this reader refuses (of a newer site) is kept as it is stored', () => {
        const future = source({ definition: { lang: 2, kind: 'order', keys: [] } })
        const built = buildSourceSave(doc({ 'source-1': future }), { name: { pt: 'Nova' }, definition: byDuration })
        expect(built.data.sources['source-1']).toBe(future)
        expect(built.id).toBe('source-2')
    })

    it('what is not a source is never written: a definition out of the language, no name, an id that is not stored, a 21st source', () => {
        expect(() => buildSourceSave(null, { name: { pt: 'x' }, definition: { lang: 1, kind: 'order', keys: [] } })).toThrow(/does not pass the check \(definition\)/)
        expect(() => buildSourceSave(null, { name: { pt: '' }, definition: byDuration })).toThrow(/\(name\)/)
        expect(() => buildSourceSave(doc(), { id: 'source-9', name: { pt: 'x' }, definition: byDuration })).toThrow(/no stored source/)
        const full = doc(Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`source-${i + 1}`, source()])))
        expect(() => buildSourceSave(full, { name: { pt: 'x' }, definition: byDuration })).toThrow(/already 20/)
    })

    it('the id of a new source is one past the highest ever taken', () => {
        expect(nextSourceId([])).toBe('source-1')
        expect(nextSourceId(['source-2', 'source-10', 'other'])).toBe('source-11')
    })
})

describe('a recipe points to an own source by `own:<id>` (REQ-04)', () => {
    it('the reference and its id', () => {
        expect(ownSourceRef('source-3')).toBe('own:source-3')
        expect(ownSourceIdOf('own:source-3')).toBe('source-3')
        expect(ownSourceIdOf('spotify')).toBeNull()
        expect(ownSourceIdOf('own:')).toBeNull()
        expect(ownSourceIdOf('own:Not An Id')).toBeNull()
        expect(ownSourceIdOf(7)).toBeNull()
    })

    it('a recipe made of blocks may name an own source; anything else that is not a fixed source is still refused', () => {
        expect(validateRecipeDefinition({ source: 'own:source-3' }).ok).toBe(true)
        expect(validateRecipeDefinition({ source: 'own:' }).ok).toBe(false)
        expect(validateRecipeDefinition({ source: 'future:thing' }).ok).toBe(false)
    })
})
