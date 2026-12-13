/**
 * The feature «Discogs values» in hand, for the tests that draw a screen (F93): in the app its module comes through the gate
 * of the features when the feature is on; a test that draws the inventory or the shell with the values on has it from the
 * start, as the screen has by then. `discogsFeature(false)` takes it away: the feature is off and none of its code exists.
 */
import { pieces } from '../../public/js/features/discogs/pieces'
import { command, run, value } from '../../public/js/features/discogs/parts.js'
import { featureModules } from '../../public/js/stores/featureModules.js'
import { registerTexts } from '../../public/js/i18n/t.js'
import { en, pt } from '../../public/js/features/discogs/texts.js'

// the words of the feature, as its module registers them when it comes down
registerTexts('en', en)
registerTexts('pt', pt)

export const discogsFeature = (on: boolean): void => { featureModules.set('discogsValues', on ? { pieces, value, run, command } : null) }

discogsFeature(true)
