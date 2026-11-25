/**
 * The feature «Discogs values» in hand, for the tests that draw a screen (F93): in the app its module comes through the gate
 * of the features when the feature is on; a test that draws the inventory or the shell with the values on has it from the
 * start, as the screen has by then. `discogsFeature(false)` takes it away: the feature is off and none of its code exists.
 */
import { pieces } from '../../public/js/features/discogs/pieces'
import { featureModules } from '../../public/js/stores/featureModules.js'

export const discogsFeature = (on: boolean): void => { featureModules.set('discogsValues', on ? { pieces } : null) }

discogsFeature(true)
