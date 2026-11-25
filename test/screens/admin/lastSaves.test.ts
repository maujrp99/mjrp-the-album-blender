/**
 * F100 (UAT-334): «Última publicação» is read from what the Painel already records of each save (cmsWork/save_<doc>: who and
 * when), with no new field and no new rule: the content store asks the work area for the five documents it publishes.
 */
import { describe, expect, it } from 'vitest'
import { PUBLISHED_DOCS, contentStore, millisOf, type ContentRepository } from '../../../public/js/screens/admin/contentStore'

const repository = (works: Record<string, object | null>, asked: string[] = []) => ({
    readWork: async (id: string) => { asked.push(id); if (id === 'save_recipes') throw new Error('offline'); return works[id] ?? null },
}) as unknown as ContentRepository
const store = (works: Record<string, object | null>, asked?: string[]) => contentStore({ repository: async () => repository(works, asked), uid: () => 'me', code: { en: {}, pt: {} }, readDocument: () => ({ ok: false }) })

describe('the last saves of the Painel', () => {
    it('asks the work area for the save of each published document, and a read that fails is only one document less', async () => {
        const asked: string[] = []
        const saves = await store({
            save_texts_pt: { doc: 'texts_pt', keys: ['a', 'b'], updatedBy: 'me', updatedAt: { toMillis: () => 1700 } },
            save_crate: { doc: 'crate', keys: ['sideA'], updatedBy: 'someone', updatedAt: { seconds: 2 } },
            save_identity: { doc: 'identity', keys: ['order'], updatedBy: 'me', updatedAt: null },
            save_texts_en: { doc: 'texts_en' },
        }, asked).lastSaves!()
        expect(asked).toEqual(PUBLISHED_DOCS.map((doc) => `save_${doc}`))
        expect(saves).toEqual([
            { doc: 'texts_pt', at: 1700, mine: true, keys: 2 },
            { doc: 'crate', at: 2000, mine: false, keys: 1 },
            { doc: 'identity', at: null, mine: true, keys: 1 },
        ])
    })

    it('reads the moment of a stored timestamp', () => {
        expect(millisOf({ toMillis: () => 5 })).toBe(5)
        expect(millisOf({ seconds: 3, nanoseconds: 0 })).toBe(3000)
        expect(millisOf(null)).toBeNull()
        expect(millisOf('2026')).toBeNull()
    })
})
