/**
 * inventoryViewMode - which view of the inventory is drawn (F75 on the computer, F89 on the phone, F111 by genre).
 *
 * The computer draws a grid of cards or a list and keeps the person's choice in
 * `mjrp_inventory_view_mode`; with no choice it draws the grid. The phone keeps the SAME choice
 * (the albums screen does the same with `albumsViewMode`); since F128 («Transformar») a person who
 * never chose sees the wall of covers, as the computer sees its grid (before, the list). Pure.
 */

import { GENRE_VIEW, SUBGENRE_VIEW, VIEW_STORAGE_KEY } from './inventoryViewKey.js'

/** Where the choice is kept: the key the computer has always used. */
export { VIEW_STORAGE_KEY }

/** The views, as they are kept: «grid» is the gallery of covers; «genre» the sections by genre (F111); «subgenre» the phone's cards of subgenres (2026-12-20). */
export const ViewMode = Object.freeze({ GRID: 'grid', LIST: 'list', GENRE: GENRE_VIEW, SUBGENRE: SUBGENRE_VIEW })

/** Is this one of the views (a stored value may be anything)? */
export const isViewMode = (value) => Object.values(ViewMode).includes(value)

/**
 * The view the phone draws.
 * @param {{ viewMode?: string, viewChosen?: boolean }} [state] - `viewChosen`: the person chose one
 * @returns {string} ViewMode.LIST, GENRE or SUBGENRE only for someone who chose it; otherwise ViewMode.GRID (the wall, F128)
 */
export function viewForPhone(state) {
    const chosen = state?.viewChosen === true ? state.viewMode : null
    return chosen === ViewMode.LIST || chosen === ViewMode.GENRE || chosen === ViewMode.SUBGENRE ? chosen : ViewMode.GRID
}
