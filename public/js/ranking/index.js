/**
 * Ranking Strategies Registry
 * Exports all available ranking strategies.
 */
import { BalancedRankingStrategy } from './BalancedRankingStrategy.js'
import { SpotifyRankingStrategy } from './SpotifyRankingStrategy.js'
import { BEARankingStrategy } from './BEARankingStrategy.js'
import { UserRankingStrategy } from './UserRankingStrategy.js'

export {
    BalancedRankingStrategy,
    SpotifyRankingStrategy,
    BEARankingStrategy,
    UserRankingStrategy
}

/**
 * Get a strategy instance by ID
 * @param {string} id - Strategy ID ('balanced', 'spotify', 'bea', 'user')
 * @returns {RankingStrategy} Strategy instance (defaulting to Balanced)
 */
export function createRankingStrategy(id) {
    switch (id) {
        case 'spotify':
            return new SpotifyRankingStrategy()
        case 'bea':
            return new BEARankingStrategy()
        case 'user':
            return new UserRankingStrategy()
        case 'balanced':
        case 'combined':  // Alias for balanced (used by Blending Menu UI)
        default:
            return new BalancedRankingStrategy()
    }
}

/**
 * A ranking source a person made, written as data (F99): its interpreter is loaded only when one is asked for, so it
 * stays out of the first load. A definition that is not of the language is refused (RankingSourceRefused, with the
 * reasons): it never becomes the balanced ranking in silence.
 * @param {unknown} definition - a definition of the language (shared/content/rankingSource.js)
 * @returns {Promise<RankingStrategy>}
 */
export async function createOwnRankingStrategy(definition) {
    const { DeclarativeRankingStrategy } = await import('./DeclarativeRankingStrategy.js')
    return new DeclarativeRankingStrategy(definition)
}

