/**
 * inventoryViewKey - where the view of the inventory is kept, and the value of the view by genre (F111). Apart from inventoryViewMode.js so the
 * route /genres (app.js, in the first download) can choose the view without bringing the rules of the views with it.
 */

/** Where the choice is kept: the key the computer has always used. */
export const VIEW_STORAGE_KEY = 'mjrp_inventory_view_mode'

/** The view of the sections by genre, as it is kept. */
export const GENRE_VIEW = 'genre'

/** The phone's view of the subgenres (2026-12-20), as it is kept. */
export const SUBGENRE_VIEW = 'subgenre'
