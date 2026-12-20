/**
 * genreTexts - registers the words of grouping the inventory by genre (F111) in the two languages. Imported by the modules that say them
 * (the controller of the inventory, the groups by genre, the section of genres in the window of an album), which are loaded with the inventory
 * screen: the words never weigh on the first download of the site. What the owner published for them in the Painel goes over them, as over any
 * text of the site.
 */
import { registerTexts } from './t.js'
import { inventoryGenres as en } from './en/inventoryGenres.js'
import { inventoryGenres as pt } from './pt/inventoryGenres.js'
import { extendPublishedReserve } from '../services/content/contentWiring.js'

registerTexts('en', en)
registerTexts('pt', pt)
extendPublishedReserve(en)

export const GENRE_TEXTS = Object.freeze({ en, pt })
