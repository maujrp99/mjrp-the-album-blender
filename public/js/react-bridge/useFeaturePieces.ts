/**
 * The pieces a feature with a switch gives the screens, read by a component (F93, NFR-03): null while the feature is not on,
 * and the component draws again when the module of the feature comes or goes (stores/featureModules.js).
 */
import { featureBuyStores, featureModules, featurePieces } from '../stores/featureModules.js'
import { useStore } from './useStore'

export function useFeaturePieces<Pieces = Record<string, never>>(id: string): Pieces | null {
    return useStore(featureModules, () => featurePieces(id) as Pieces | null)
}

/** The stores the features that are on add to «Where to buy», for a piece of ui/ (it reads no store itself). */
export function useFeatureBuyStores(): Array<{ id: string; name: string; address: (artist: string, title: string) => unknown }> {
    useStore(featureModules, () => featureModules.modules.size)
    return featureBuyStores()
}
