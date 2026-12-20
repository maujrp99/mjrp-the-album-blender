/**
 * The texts of the code the Painel's «Textos» works on (F82; F93): the site's own dictionaries, and the dictionary of each
 * feature with a switch. The words of a feature come down with its module, not with the site's dictionaries (NFR-03), so a
 * visitor with the feature off never downloads them; the Painel is the administrator's alone and loads them always, so the
 * owner goes on editing them like any other text.
 *
 * Since F101 (REQ-02) the Painel's own words (`admin.*`) are among them: the owner changes the text of his own tool in
 * «Textos». They come down only with the Painel (adminPanel.ts registers them), and the Painel adds their English to the
 * reserve of the site's reader, so what is published for them is spoken by the Painel (adminPanel.ts, `extendPublishedReserve`).
 *
 * The words of the inventory by genre (F111) come down with the inventory screen (i18n/genreTexts.js), not with the site's
 * dictionaries; until F119 the Painel did not load them, so «Textos» did not list them. They are here now.
 */
import { en } from '../../i18n/en/index.js'
import { pt } from '../../i18n/pt/index.js'
import { en as discogsEn, pt as discogsPt } from '../../features/discogs/texts.js'
import { inventoryGenres as genresEn } from '../../i18n/en/inventoryGenres.js'
import { inventoryGenres as genresPt } from '../../i18n/pt/inventoryGenres.js'
import { admin as adminEn } from '../../i18n/en/admin.js'
import { admin as adminPt } from '../../i18n/pt/admin.js'

/** The English of the code: the reserve every text is checked against in the Painel. */
export const panelEnglish: Record<string, string> = { ...(en as Record<string, string>), ...genresEn, ...discogsEn, ...adminEn }
/** The Portuguese of the code. */
export const panelPortuguese: Record<string, string> = { ...(pt as Record<string, string>), ...genresPt, ...discogsPt, ...adminPt }
