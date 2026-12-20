/**
 * The Mauctus filter bar in the parity proofs (F114, REQ-01 to REQ-04).
 *
 * THE DECIDED DIFFERENCE (MJRP, 2026-12-19 19:02): the bar of filters of Album Series, Playlists and the inventory is the Mauctus bar (the
 * search folded in an icon, a funnel that opens the order and the groups, the chips of the filters on, icon buttons). The old pages had
 * a row of lists (`<select>`). The proofs written before F114 keep asking for those lists, so:
 *
 * - `chooseOnBar` plays the old step on the new bar: «choose X in the list of artists» is «open the funnel, press X in the group of
 *   artists, close it» (on the phone, in the sheet); «choose all» lets go every value marked; choosing a value lets go the others first (the old list held one);
 * - `canonBar` puts both pages in one form before they are compared: the bar itself (`.filters-section`), the body of the sheet of the
 *   filters and the fold-all icon are taken out of both; everything else of the page is compared to the letter;
 * - `canonFocus` says «the filter bar» for a focus on any control of either bar.
 *
 * The bar itself is proven by test/ui/FilterToolbar.test.tsx and by the toolbar test of each screen.
 */
import { act } from 'react'

const tick = () => new Promise(resolve => setImmediate(resolve))
const settle = async () => { for (let i = 0; i < 5; i++) await tick() }

/** The old lists and the group of the new bar each one was: `#filter-artist` → `artist`, `#genericSort` → the order. */
const LISTS: Array<[RegExp, (match: RegExpMatchArray) => string]> = [
    [/^#(?:filter|sheetFilter_)-?(\w+)$/, (m) => m[1]],
    [/^#genericSort$/, () => 'sort'],
    [/^#sheetSort$/, () => 'sort'],
    [/^#inventorySort$/, () => 'sort'],
    [/^#formatFilter$/, () => 'format']
]

/** The group of the new bar an old list stands for, or null when the selector is not one of the old lists. */
export function groupOfList(selector: string): string | null {
    for (const [pattern, group] of LISTS) {
        const match = selector.match(pattern)
        if (match) return group(match)
    }
    return null
}

/** A value as it goes between the quotes of an attribute selector (jsdom has no `CSS.escape`). */
const escapeValue = (value: string): string => value.replace(/["\\]/g, '\\$&')

/**
 * True while the bar lets go a value on the way to another one: the old list went from one value to the next in one step, the new bar
 * takes two, and the loads of the step between are not part of the comparison (the recorders of the scenarios read this).
 */
export const lettingGo = { on: false }

const sheetBody = (): HTMLElement | null => document.querySelector<HTMLElement>('.filter-sheet-window .filter-sheet')

/**
 * An old list held one value, so choosing in it replaced what was chosen: on the new bar, where a group holds several (F114), that is
 * «let go every other value of the group, then mark this one», one press at a time, each drawn before the next.
 */
const press = async (root: () => ParentNode, group: string, value: string): Promise<void> => {
    if (group === 'sort') {
        root().querySelector<HTMLButtonElement>(`[data-sort="${escapeValue(value)}"]`)?.click()
        return
    }
    for (let guard = 0; guard < 50; guard++) {
        const other = [...root().querySelectorAll<HTMLButtonElement>(`[data-filter-group="${group}"][aria-pressed="true"]`)].find(button => value === 'all' || button.dataset.value !== value)
        if (!other) break
        // a step the old list never took: what it asks of the outside is not compared (see `lettingGo`)
        lettingGo.on = value !== 'all'
        other.click()
        await settle()
        lettingGo.on = false
    }
    if (value === 'all') return
    const option = root().querySelector<HTMLButtonElement>(`[data-filter-group="${group}"][data-value="${escapeValue(value)}"]`)
    if (!option) throw new Error(`the bar has no «${value}» in the group «${group}»`)
    if (option.getAttribute('aria-pressed') !== 'true') option.click()
}

/** Plays «choose `value` in the old list `selector`» on the new bar, the way a person would. */
export async function chooseOnBar(selector: string, value: string): Promise<void> {
    const group = groupOfList(selector)
    if (!group) throw new Error(`${selector} is not one of the old lists`)
    await act(async () => {
        const open = sheetBody()
        if (open) { await press(() => sheetBody() ?? open, group, value); await settle(); return }
        const funnel = document.querySelector<HTMLButtonElement>('#filtersButton')
        if (!funnel) throw new Error('the bar has no funnel')
        funnel.click()
        await settle()
        const sheet = sheetBody()
        if (!(sheet ?? document.querySelector('#filtersPanel'))) throw new Error('the funnel opened nothing')
        await press(() => (sheetBody() ?? document.querySelector('#filtersPanel')) as ParentNode, group, value)
        await settle()
        if (sheet) document.querySelector<HTMLButtonElement>('.filter-sheet-window .sheet__close')?.click()
        else if (document.querySelector('#filtersPanel')) document.querySelector<HTMLButtonElement>('#filtersButton')?.click()
        await settle()
    })
}

/** Both pages in one form: the bar, the body of the sheet of the filters and the fold-all icon taken out (see above). */
export function canonBar(html: string | null): string | null {
    if (!html || !html.startsWith('<')) return html
    const box = document.createElement('div')
    box.innerHTML = html
    box.querySelectorAll('.filters-section').forEach(bar => bar.replaceWith(Object.assign(document.createElement('div'), { className: 'canon-filter-bar' })))
    box.querySelectorAll('.filter-sheet-window .sheet__body').forEach(body => { body.innerHTML = '' })
    box.querySelectorAll('.fold-all, .series-fold-all').forEach(element => element.remove())
    return box.innerHTML
}

/** A focus on a control of either bar (or of the sheet of the filters) is «the filter bar». */
const BAR_CONTROL = /#(filter-|sheetFilter_|genericSort|genericSearch|genericRefresh|viewModeGrid|viewModeList|filtersButton|filterFind_|seriesFoldAll|playlistsFoldAll|inventoryFoldAll|inventorySearch|inventorySort|formatFilter|toggleViewMode)|\.(filters-phone-button|filters-chip|filter-panel__|filter-sheet__|fbar__|icon-button)/

export function canonFocus(text: string | null): string | null {
    if (!text || text.startsWith('<') || text.startsWith('[')) return text
    return BAR_CONTROL.test(text) ? 'the filter bar' : text
}

/**
 * The focus of one step, compared: the same words, or the one decided difference of the icons (F114): a press on an icon of the bar (the
 * views, the fold-all) leaves the focus on that icon, where the old bar was drawn anew and let the focus go to the page.
 */
export function sameFocus(now: string | null, before: string | null): boolean {
    const a = canonFocus(now)
    const b = canonFocus(before)
    return a === b || (a === 'the filter bar' && b === 'the page')
}
