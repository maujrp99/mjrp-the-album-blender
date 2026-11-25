/**
 * The texts of the code the Painel's «Textos» works on (F82; F93): the site's own dictionaries, and the dictionary of each
 * feature with a switch. The words of a feature come down with its module, not with the site's dictionaries (NFR-03), so a
 * visitor with the feature off never downloads them; the Painel is the administrator's alone and loads them always, so the
 * owner goes on editing them like any other text.
 */
import { en } from '../../i18n/en/index.js'
import { pt } from '../../i18n/pt/index.js'
import { en as discogsEn, pt as discogsPt } from '../../features/discogs/texts.js'

/** The English of the code: the reserve every text is checked against in the Painel. */
export const panelEnglish: Record<string, string> = { ...(en as Record<string, string>), ...discogsEn }
/** The Portuguese of the code. */
export const panelPortuguese: Record<string, string> = { ...(pt as Record<string, string>), ...discogsPt }
