/**
 * F104 (REQ-01, REQ-02): «Duplicar» on each row of the Painel's «Receitas da Mistura». The copy is born right below the original, hidden,
 * new and not saved, with an id never used, «(cópia)» / «(copy)» in its names, the same look, shown ingredients, starts and blocks, and
 * goes live with the existing «Salvar». A «Top N» of the code duplicates as a recipe made of blocks, with the blocks the code writes it in
 * (algorithms/recipeCatalog.js `codeBlocksOf`); the balanced playlists, which do not fit in blocks, offer no «Duplicar» and say why.
 */
import { describe, it, expect, afterEach } from 'vitest'
import { PanelShell, type PanelProps } from '../../../public/js/screens/admin/PanelShell'
import { PREVIEW_KEY, setLocale } from '../../../public/js/i18n/t.js'
import { RECIPES_LIMITS, readRecipesDocument } from '../../../shared/content/recipes.js'
import { getAlgorithm } from '../../../public/js/algorithms/index.js'
import { codeBlocksOf, codeCatalog, codeRecipesShape } from '../../../public/js/algorithms/recipeCatalog.js'
import { changesOf, documentOf, draftOf, duplicateRecipe, moveRecipe, recommend, removeCopy, setVisible, withRecipe, type CodeBlocks, type Dictionary, type Draft } from '../../../public/js/screens/admin/recipesModel'
import { renderScreen, type RenderedScreen } from '../../support/renderScreen'
import { panelProps, type PropsOptions } from './support'

const dictionary: Dictionary = (id, field, locale) => `${id}.${field}.${locale}`
const fromCode = () => draftOf(codeCatalog(), dictionary)
const MARK = { pt: ' (cópia)', en: ' (copy)' }
const blocks = codeBlocksOf as CodeBlocks
const duplicate = (draft: Draft, id: string) => duplicateRecipe(draft, id, MARK, blocks)!
const validOf = (draft: Draft) => readRecipesDocument({ _schemaVersion: 1, rev: 1, ...documentOf(draft, dictionary) }, { code: codeRecipesShape(), whole: true })

describe('REQ-01: the copy of a recipe of the list (the model)', () => {
    it('is born right below the original, hidden, new, with an id never used, and the original is untouched', () => {
        const before = fromCode()
        const { draft, id } = duplicate(before, 'deep-cuts')
        expect(id).toBe('blocks-1')
        expect(draft.order).toEqual(['mjrp-balanced-cascade', 'top-n-popular', 'top-n-acclaimed', 'top-n-user', 'deep-cuts', 'blocks-1', 'least-played'])
        expect(draft.recipes[id]).toMatchObject({ visible: false, origin: 'blocks', fromCode: false, isNew: true })
        expect(draft.recipes['deep-cuts']).toEqual(before.recipes['deep-cuts'])
        expect(draft.recommended).toBe(before.recommended)
        // the order and the new recipe
        expect(changesOf(before, draft)).toBe(2)
    })

    it('says «(cópia)» in Portuguese and «(copy)» in English, and keeps the look, the shown ingredients, the starts and the blocks', () => {
        const changed = withRecipe(fromCode(), 'deep-cuts', { look: { color: 'fire', icon: 'flame' }, shown: ['trackCount', 'skip', 'duration'], start: { trackCount: 5, skip: 4, duration: 90 } })
        const { draft, id } = duplicate(changed, 'deep-cuts')
        const copy = draft.recipes[id]
        expect(copy.texts.pt.name).toBe('deep-cuts.name.pt (cópia)')
        expect(copy.texts.en.name).toBe('deep-cuts.name.en (copy)')
        expect(copy.texts.pt.description).toBe('deep-cuts.description.pt')
        expect(copy.texts.en.badge).toBe('deep-cuts.badge.en')
        expect(copy.look).toEqual({ color: 'fire', icon: 'flame' })
        expect(copy.shown).toEqual(['trackCount', 'skip', 'duration'])
        expect(copy.start).toEqual({ trackCount: 5, skip: 4, duration: 90 })
        expect(copy.definition).toEqual(changed.recipes['deep-cuts'].definition)
        // a copy, not the same objects: changing the copy never changes the original
        expect(copy.definition).not.toBe(changed.recipes['deep-cuts'].definition)
        expect(copy.look).not.toBe(changed.recipes['deep-cuts'].look)
    })

    it('a second copy takes the next id and stays right below the recipe it copies; what is saved passes the validator of the save', () => {
        const first = duplicate(fromCode(), 'deep-cuts')
        const second = duplicate(first.draft, 'deep-cuts')
        expect(second.id).toBe('blocks-2')
        // P2 of the UX critique: the same recipe duplicated again never gives two recipes of the same name
        expect(second.draft.recipes['blocks-1'].texts).toMatchObject({ pt: { name: 'deep-cuts.name.pt (cópia)' }, en: { name: 'deep-cuts.name.en (copy)' } })
        expect(second.draft.recipes['blocks-2'].texts).toMatchObject({ pt: { name: 'deep-cuts.name.pt (cópia 2)' }, en: { name: 'deep-cuts.name.en (copy 2)' } })
        const third = duplicate(second.draft, 'deep-cuts')
        expect(third.draft.recipes[third.id].texts).toMatchObject({ pt: { name: 'deep-cuts.name.pt (cópia 3)' }, en: { name: 'deep-cuts.name.en (copy 3)' } })
        expect(second.draft.order.slice(4, 7)).toEqual(['deep-cuts', 'blocks-2', 'blocks-1'])
        const copyOfCopy = duplicate(second.draft, 'blocks-1')
        expect(copyOfCopy.draft.recipes[copyOfCopy.id].texts.pt.name).toBe('deep-cuts.name.pt (cópia) (cópia)')
        expect(validOf(copyOfCopy.draft)).toMatchObject({ ok: true })
    })

    it('a name at the limit of the document still fits with the mark of a copy', () => {
        const long = 'n'.repeat(RECIPES_LIMITS.name)
        const texts = { pt: { name: long, description: '', badge: '' }, en: { name: '', description: '', badge: '' } }
        const { draft, id } = duplicate(withRecipe(fromCode(), 'least-played', { texts }), 'least-played')
        expect(Array.from(draft.recipes[id].texts.pt.name)).toHaveLength(RECIPES_LIMITS.name)
        expect(draft.recipes[id].texts.pt.name.endsWith(' (cópia)')).toBe(true)
        expect(draft.recipes[id].texts.en.name).toBe('')
        expect(validOf(draft)).toMatchObject({ ok: true })
    })
})

describe('REQ-01: the names of the copies and taking an unsaved copy off (the UX critique of the prototype)', () => {
    it('the number counts for the two languages together, and a numbered name at the limit still fits', () => {
        // only the English «(copy)» is taken: the copy is «2» in both languages
        const named = withRecipe(fromCode(), 'least-played', { texts: { ...fromCode().recipes['least-played'].texts, en: { name: 'deep-cuts.name.en (copy)', description: '', badge: '' } } })
        const { draft, id } = duplicate(named, 'deep-cuts')
        expect(draft.recipes[id].texts).toMatchObject({ pt: { name: 'deep-cuts.name.pt (cópia 2)' }, en: { name: 'deep-cuts.name.en (copy 2)' } })
        const long = withRecipe(fromCode(), 'deep-cuts', { texts: { pt: { name: 'n'.repeat(RECIPES_LIMITS.name), description: '', badge: '' }, en: { name: '', description: '', badge: '' } } })
        const twice = duplicate(duplicate(long, 'deep-cuts').draft, 'deep-cuts')
        const names = twice.draft.order.map((one) => twice.draft.recipes[one].texts.pt.name)
        expect(new Set(names).size).toBe(names.length)
        expect(twice.draft.recipes[twice.id].texts.pt.name.endsWith(' (cópia 2)')).toBe(true)
        expect(Array.from(twice.draft.recipes[twice.id].texts.pt.name)).toHaveLength(RECIPES_LIMITS.name)
        expect(validOf(twice.draft)).toMatchObject({ ok: true })
    })

    it('an unsaved copy leaves the list by itself: the other changes stay, and nothing else leaves', () => {
        const before = fromCode()
        const changed = moveRecipe(setVisible(before, 'least-played', false).draft, 4, 1)
        const { draft, id } = duplicate(changed, 'top-n-popular')
        expect(draft.recipes[id]).toMatchObject({ isNew: true, isCopy: true })
        const without = removeCopy(draft, id)!
        expect(without).toEqual(changed)
        expect(changesOf(before, without)).toBe(2)
        // a recipe that is not an unsaved copy never leaves: one of the code, one read from the published list
        expect(removeCopy(draft, 'top-n-popular')).toBeNull()
        expect(removeCopy(draft, 'mjrp-balanced-cascade')).toBeNull()
        const saved = draftOf({ ...codeCatalog(), recipes: [...codeCatalog().recipes, { ...codeCatalog().recipes[4], id: 'blocks-1', fromCode: false }] }, dictionary)
        expect(removeCopy(saved, 'blocks-1')).toBeNull()
        // the id of a copy taken off was never published: the next copy takes it
        expect(duplicate(without, 'deep-cuts').id).toBe(id)
    })

    it('a copy that became the recommended stays until another is recommended', () => {
        const { draft, id } = duplicate(fromCode(), 'deep-cuts')
        const recommended = recommend(setVisible(draft, id, true).draft, id).draft
        expect(removeCopy(recommended, id)).toBeNull()
        expect(removeCopy(recommend(recommended, 'deep-cuts').draft, id)!.order).not.toContain(id)
    })
})

describe('REQ-02: a recipe of the code that has a form in blocks duplicates as a recipe of blocks (the model)', () => {
    it.each(['top-n-popular', 'top-n-acclaimed', 'top-n-user'])('«%s» duplicates with the blocks the code writes it in, its look, ingredients and starts', (id) => {
        const before = withRecipe(fromCode(), id, { start: { trackCount: 5 } })
        expect(before.recipes[id].definition).toBeNull()
        const { draft, id: copyId } = duplicate(before, id)
        const copy = draft.recipes[copyId]
        // the mapping is the engine's own (F92 REQ-05): the static definition of the class, never written again here
        expect(copy.definition).toEqual({ ...getAlgorithm(id).definition })
        expect(copy.definition).toMatchObject({ direction: 'top', skip: 0 })
        expect(copy.origin).toBe('blocks')
        expect(copy.shown).toEqual(before.recipes[id].shown)
        expect(copy.start).toEqual({ trackCount: 5 })
        expect(copy.look).toEqual(before.recipes[id].look)
        expect(draft.order[draft.order.indexOf(id) + 1]).toBe(copyId)
        // the original stays a recipe of the code, with no blocks in the document
        const document = documentOf(draft, dictionary)
        expect(document.recipes[id].definition).toBeUndefined()
        expect(document.recipes[copyId].definition).toEqual(copy.definition)
        expect(validOf(draft)).toMatchObject({ ok: true })
    })

    it('«top N by popularity» is spotify, from the top, skip 0', () => {
        expect(codeBlocksOf('top-n-popular')).toMatchObject({ source: 'spotify', direction: 'top', skip: 0 })
        expect(codeBlocksOf('top-n-acclaimed')).toMatchObject({ source: 'bea', direction: 'top', skip: 0 })
    })

    it('a start on the shuffle, which a recipe made of blocks does not have, is left out of the copy', () => {
        const before = withRecipe(fromCode(), 'top-n-popular', { start: { groupingStrategy: 'shuffle', trackCount: 4 } })
        const { draft, id } = duplicate(before, 'top-n-popular')
        expect(draft.recipes[id].start).toEqual({ trackCount: 4 })
        expect(before.recipes['top-n-popular'].start).toEqual({ groupingStrategy: 'shuffle', trackCount: 4 })
    })

    it('the balanced playlists do not fit in blocks: nothing is duplicated', () => {
        expect(codeBlocksOf('mjrp-balanced-cascade')).toBeNull()
        expect(duplicateRecipe(fromCode(), 'mjrp-balanced-cascade', MARK, blocks)).toBeNull()
    })
})

/* ---------- the screen ---------- */

let open: RenderedScreen | null = null
afterEach(async () => { await open?.leave(); open = null; window.localStorage.removeItem(PREVIEW_KEY); await setLocale('en') })

const CODE_ORDER = 'mjrp-balanced-cascade top-n-popular top-n-acclaimed top-n-user deep-cuts least-played'

async function show(options: PropsOptions = {}) {
    const props = panelProps({ section: 'recipes', ...options })
    open = await renderScreen<PanelProps>(PanelShell, props, { screen: 'admin' })
    const app = open.app
    const act = open.act
    const click = (selector: string) => act(() => { (app.querySelector(selector) as HTMLElement).click() })
    const text = (selector: string) => app.querySelector(selector)?.textContent ?? ''
    const order = () => [...app.querySelectorAll('[data-rid]')].map((row) => row.getAttribute('data-rid')).join(' ')
    const row = (id: string) => `[data-rid="${id}"]`
    return { props, app, act, click, text, order, row, store: props.recipes.store }
}

type Saved = { order: string[]; recommended: string; recipes: Record<string, { visible: boolean; look: object; texts: Record<string, Record<string, string>>; shown: string[]; start: object; definition?: object }> }

describe('REQ-01: «Duplicate» on a row of the list (the screen)', () => {
    it('the copy shows right below the original, hidden, new and not saved, named «(copy)», and the line under the list says so', async () => {
        const { app, click, row, order, text } = await show()
        await click(`${row('deep-cuts')} [data-act="duplicate"]`)
        expect(order()).toBe('mjrp-balanced-cascade top-n-popular top-n-acclaimed top-n-user deep-cuts blocks-1 least-played')
        expect(text(`${row('blocks-1')} .rcp-row-t b`)).toBe('deep-cuts · name · en (copy)')
        expect(app.querySelector(`${row('blocks-1')} [role="switch"]`)?.getAttribute('aria-checked')).toBe('false')
        expect(app.querySelector(`${row('blocks-1')} [data-tag="hidden"]`)).not.toBeNull()
        expect(app.querySelector(`${row('blocks-1')} [data-tag="new"]`)).not.toBeNull()
        expect(text('.rcp-said')).toContain('was duplicated')
        expect(text('.cms-bar-info b')).toBe('2 changes not saved')
        // the copy duplicates too
        expect(app.querySelector(`${row('blocks-1')} [data-act="duplicate"]`)).not.toBeNull()
    })

    it('nothing is published until «Save»; the save publishes the copy hidden, in its place, with both names, the look and the blocks', async () => {
        const { click, row, store } = await show()
        await click(`${row('deep-cuts')} [data-act="duplicate"]`)
        expect(store.saves).toHaveLength(0)
        await click('[data-act="save"]')
        await click('[data-act="save-confirm"]')
        expect(store.saves).toHaveLength(1)
        const saved = store.saves[0].recipes as Saved
        expect(saved.order.slice(4, 6)).toEqual(['deep-cuts', 'blocks-1'])
        expect(saved.recipes['blocks-1'].visible).toBe(false)
        expect(saved.recipes['blocks-1'].texts.pt.name).toBe('deep-cuts · name · pt (cópia)')
        expect(saved.recipes['blocks-1'].texts.en.name).toBe('deep-cuts · name · en (copy)')
        expect(saved.recipes['blocks-1'].look).toEqual(saved.recipes['deep-cuts'].look)
        expect(saved.recipes['blocks-1'].shown).toEqual(saved.recipes['deep-cuts'].shown)
        expect(saved.recipes['blocks-1'].start).toEqual(saved.recipes['deep-cuts'].start)
        expect(saved.recipes['blocks-1'].definition).toEqual({ source: 'spotify', direction: 'top', skip: 3, take: 3, minSeconds: 0, maxSeconds: 0, grouping: 'by_album' })
        expect(readRecipesDocument({ _schemaVersion: 1, rev: 1, ...saved }, { code: codeRecipesShape(), whole: true }).ok).toBe(true)
    })

    it('«Remove the copy» takes an unsaved copy off by itself and keeps the other changes; only an unsaved copy has it', async () => {
        const { app, click, row, order, text } = await show()
        await click(`${row('least-played')} [data-act="visible"]`)
        await click(`${row('deep-cuts')} [data-act="duplicate"]`)
        expect(app.querySelectorAll('[data-act="remove-copy"]')).toHaveLength(1)
        expect(app.querySelector(`${row('blocks-1')} [data-act="remove-copy"]`)?.getAttribute('aria-label')).toBe('Remove the copy deep-cuts · name · en (copy)')
        await click(`${row('blocks-1')} [data-act="configure"]`)
        expect(app.querySelector('[data-config="blocks-1"]')).not.toBeNull()
        await click(`${row('blocks-1')} [data-act="remove-copy"]`)
        expect(order()).toBe(CODE_ORDER)
        expect(app.querySelector(`${row('least-played')} [role="switch"]`)?.getAttribute('aria-checked')).toBe('false')
        expect(text('.cms-bar-info b')).toBe('1 change not saved')
        expect(text('.rcp-said')).toContain('left the list')
        expect(app.querySelector('[data-act="remove-copy"]')).toBeNull()
        // the next copy takes the id of the one taken off, and does not open by itself
        await click(`${row('top-n-popular')} [data-act="duplicate"]`)
        expect(order()).toContain('top-n-popular blocks-1')
        expect(app.querySelector('[data-config="blocks-1"]')).toBeNull()
    })

    it('duplicating the same recipe twice numbers the second; once saved, a copy is a recipe as any other and cannot be removed', async () => {
        const { app, click, row, order, text, store } = await show()
        await click(`${row('deep-cuts')} [data-act="duplicate"]`)
        await click(`${row('deep-cuts')} [data-act="duplicate"]`)
        expect(order()).toContain('deep-cuts blocks-2 blocks-1')
        expect(text(`${row('blocks-1')} .rcp-row-t b`)).toBe('deep-cuts · name · en (copy)')
        expect(text(`${row('blocks-2')} .rcp-row-t b`)).toBe('deep-cuts · name · en (copy 2)')
        expect(app.querySelectorAll('[data-act="remove-copy"]')).toHaveLength(2)
        await click('[data-act="save"]')
        await click('[data-act="save-confirm"]')
        expect((store.saves[0].recipes as Saved).recipes['blocks-2'].texts.pt.name).toBe('deep-cuts · name · pt (cópia 2)')
        expect(app.querySelector('[data-state="saved"]')).not.toBeNull()
        expect(order()).toContain('deep-cuts blocks-2 blocks-1')
        expect(app.querySelector('[data-act="remove-copy"]')).toBeNull()
        expect(app.querySelector(`${row('blocks-1')} [data-tag="new"]`)).toBeNull()
    })

    it('«Discard» takes the copy away', async () => {
        const { click, row, order } = await show()
        await click(`${row('least-played')} [data-act="duplicate"]`)
        expect(order()).toContain('least-played blocks-1')
        await click('[data-act="discard"]')
        expect(order()).not.toContain('blocks-1')
    })

    it('in Portuguese the button is «Duplicar», named by its recipe, and the copy is «(cópia)»', async () => {
        window.localStorage.setItem(PREVIEW_KEY, 'pt')
        expect(await setLocale('pt')).toBe(true)
        const { app, click, row, text } = await show()
        const button = app.querySelector(`${row('deep-cuts')} [data-act="duplicate"]`)!
        expect(button.textContent).toBe('Duplicar')
        expect(button.getAttribute('aria-label')).toBe('Duplicar deep-cuts · name · pt')
        await click(`${row('deep-cuts')} [data-act="duplicate"]`)
        expect(text(`${row('blocks-1')} .rcp-row-t b`)).toBe('deep-cuts · name · pt (cópia)')
        expect(text('.rcp-said')).toContain('foi duplicada')
        expect(text(`${row('blocks-1')} [data-act="remove-copy"]`)).toBe('Tirar a cópia')
        expect(app.textContent).not.toMatch(/disco/i)
    })
})

describe('REQ-02: the recipes of the code on the list (the screen)', () => {
    it('a «Top N» duplicates as a recipe of blocks with the same blocks, and its «Configure» opens «Change the blocks»', async () => {
        const { app, click, row, text, store } = await show()
        await click(`${row('top-n-popular')} [data-act="duplicate"]`)
        expect(text(`${row('blocks-1')} .rcp-row-t small`)).toContain('of blocks')
        expect(text(`${row('top-n-popular')} .rcp-row-t small`)).toContain('of the code')
        await click(`${row('blocks-1')} [data-act="configure"]`)
        expect(app.querySelector('[data-config="blocks-1"] [data-act="edit-blocks"]')).not.toBeNull()
        await click('[data-act="save"]')
        await click('[data-act="save-confirm"]')
        const saved = store.saves[0].recipes as Saved
        expect(saved.order.slice(1, 3)).toEqual(['top-n-popular', 'blocks-1'])
        expect(saved.recipes['blocks-1'].definition).toEqual({ ...getAlgorithm('top-n-popular').definition })
        expect(saved.recipes['blocks-1'].shown).toEqual(saved.recipes['top-n-popular'].shown)
        expect(saved.recipes['top-n-popular'].definition).toBeUndefined()
    })

    it('every row has «Duplicate» but the balanced playlists, whose row says why', async () => {
        const { app, row, text } = await show()
        for (const id of ['top-n-popular', 'top-n-acclaimed', 'top-n-user', 'deep-cuts', 'least-played']) {
            expect(app.querySelector(`${row(id)} [data-act="duplicate"]`), id).not.toBeNull()
            expect(app.querySelector(`${row(id)} [data-no-duplicate]`), id).toBeNull()
        }
        expect(app.querySelector(`${row('mjrp-balanced-cascade')} [data-act="duplicate"]`)).toBeNull()
        expect(text(`${row('mjrp-balanced-cascade')} [data-no-duplicate]`)).toBe('Cannot be duplicated: this recipe is not made of blocks.')
    })
})
